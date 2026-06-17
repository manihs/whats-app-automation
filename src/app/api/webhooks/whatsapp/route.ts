import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Meta verification handshake
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse('Forbidden', { status: 403 });
}

// Delivery status updates from Meta
export async function POST(req: NextRequest) {
  const body = await req.json();

  const statuses = body?.entry?.[0]?.changes?.[0]?.value?.statuses as
    | Array<{ id: string; status: string; timestamp: string }>
    | undefined;

  if (statuses) {
    for (const s of statuses) {
      const statusMap: Record<string, string> = {
        sent: 'SENT',
        delivered: 'DELIVERED',
        read: 'READ',
        failed: 'FAILED',
      };

      const newStatus = statusMap[s.status];
      if (!newStatus) continue;

      const ts = new Date(parseInt(s.timestamp) * 1000);

      const message = await prisma.campaignMessage.findFirst({
        where: { waMessageId: s.id },
      });

      if (!message) continue;

      await prisma.campaignMessage.update({
        where: { id: message.id },
        data: {
          status: newStatus as 'SENT' | 'DELIVERED' | 'READ' | 'FAILED',
          ...(newStatus === 'DELIVERED' && { deliveredAt: ts }),
          ...(newStatus === 'READ' && { readAt: ts }),
        },
      });

      // Update campaign counters
      if (newStatus === 'DELIVERED') {
        await prisma.campaign.update({
          where: { id: message.campaignId },
          data: { deliveredCount: { increment: 1 } },
        });
      } else if (newStatus === 'READ') {
        await prisma.campaign.update({
          where: { id: message.campaignId },
          data: { readCount: { increment: 1 } },
        });
      }
    }
  }

  return NextResponse.json({ success: true });
}
