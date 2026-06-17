import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendTemplateMessage, type TemplateParamsConfig } from '@/lib/whatsapp';
import { sleep } from '@/lib/utils';

async function executeCampaign(campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      leadList: {
        include: {
          contacts: { include: { contact: true } },
        },
      },
    },
  });

  if (!campaign) return;

  // Reset and create PENDING messages for all contacts
  await prisma.campaignMessage.deleteMany({ where: { campaignId } });

  const contacts = campaign.leadList.contacts.map((llc) => llc.contact);
  await prisma.campaignMessage.createMany({
    data: contacts.map((c) => ({ campaignId, contactId: c.id })),
  });

  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: 'RUNNING',
      startedAt: new Date(),
      totalContacts: contacts.length,
      sentCount: 0,
      failedCount: 0,
      deliveredCount: 0,
      readCount: 0,
    },
  });

  const messages = await prisma.campaignMessage.findMany({
    where: { campaignId, status: 'PENDING' },
    include: { contact: true },
  });

  const paramsConfig = campaign.templateParams as TemplateParamsConfig | null;

  for (const msg of messages) {
    // Re-check if campaign was paused
    const current = await prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { status: true },
    });
    if (current?.status === 'PAUSED') break;

    const contact = msg.contact;
    const contactVars: Record<string, string> = {
      name: contact.name,
      phone: contact.phone,
      ...(contact.variables as Record<string, string> ?? {}),
    };

    try {
      const result = await sendTemplateMessage({
        to: contact.phone,
        templateName: campaign.templateName,
        languageCode: campaign.templateLanguage,
        paramsConfig: paramsConfig ?? undefined,
        contact: contactVars,
      });

      await prisma.campaignMessage.update({
        where: { id: msg.id },
        data: { status: 'SENT', waMessageId: result.messageId, sentAt: new Date() },
      });

      await prisma.campaign.update({
        where: { id: campaignId },
        data: { sentCount: { increment: 1 } },
      });
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unknown error';

      await prisma.campaignMessage.update({
        where: { id: msg.id },
        data: { status: 'FAILED', error },
      });

      await prisma.campaign.update({
        where: { id: campaignId },
        data: { failedCount: { increment: 1 } },
      });
    }

    // 150ms delay between messages (~400 msgs/min, safe for all tiers)
    await sleep(150);
  }

  const finalCampaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { status: true },
  });

  if (finalCampaign?.status === 'RUNNING') {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const campaign = await prisma.campaign.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!campaign) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
  if (campaign.status === 'RUNNING') {
    return NextResponse.json({ error: 'Campaign is already running' }, { status: 400 });
  }

  // Fire and forget — runs async while we return 200 immediately
  executeCampaign(id).catch(async (err) => {
    console.error('Campaign execution error:', err);
    await prisma.campaign.update({
      where: { id },
      data: { status: 'FAILED' },
    });
  });

  return NextResponse.json({ success: true, message: 'Campaign started' });
}
