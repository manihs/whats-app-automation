import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const lists = await prisma.leadList.findMany({
    include: { _count: { select: { contacts: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(lists);
}

export async function POST(req: NextRequest) {
  const { name, description } = await req.json();
  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 });

  const list = await prisma.leadList.create({ data: { name, description } });
  return NextResponse.json(list, { status: 201 });
}
