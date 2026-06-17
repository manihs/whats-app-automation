import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const campaigns = await prisma.campaign.findMany({
    include: {
      leadList: { select: { id: true, name: true } },
      _count: { select: { messages: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(campaigns);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, templateName, templateLanguage, templateParams, leadListId } = body;

  if (!name || !templateName || !leadListId) {
    return NextResponse.json(
      { error: 'name, templateName, and leadListId are required' },
      { status: 400 }
    );
  }

  // Count contacts in list to set totalContacts
  const contactCount = await prisma.leadListContact.count({
    where: { leadListId },
  });

  const campaign = await prisma.campaign.create({
    data: {
      name,
      templateName,
      templateLanguage: templateLanguage ?? 'en_US',
      templateParams: templateParams ?? null,
      leadListId,
      totalContacts: contactCount,
    },
    include: { leadList: { select: { id: true, name: true } } },
  });

  return NextResponse.json(campaign, { status: 201 });
}
