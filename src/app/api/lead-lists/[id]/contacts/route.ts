import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') ?? '';

  const contacts = await prisma.contact.findMany({
    where: {
      leadListContacts: { some: { leadListId: id } },
      ...(search && {
        OR: [
          { name: { contains: search } },
          { phone: { contains: search } },
          { email: { contains: search } },
        ],
      }),
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json(contacts);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { contacts } = await req.json() as {
    contacts: Array<{ name: string; phone: string; email?: string; tags?: string[]; variables?: Record<string, string> }>;
  };

  if (!contacts?.length) {
    return NextResponse.json({ error: 'contacts array is required' }, { status: 400 });
  }

  let created = 0;
  let skipped = 0;

  for (const c of contacts) {
    if (!c.name || !c.phone) { skipped++; continue; }

    try {
      const contact = await prisma.contact.upsert({
        where: { phone: c.phone },
        update: { name: c.name, email: c.email, tags: c.tags ?? [], variables: c.variables ?? {} },
        create: { name: c.name, phone: c.phone, email: c.email, tags: c.tags ?? [], variables: c.variables ?? {} },
      });

      await prisma.leadListContact.upsert({
        where: { leadListId_contactId: { leadListId: id, contactId: contact.id } },
        update: {},
        create: { leadListId: id, contactId: contact.id },
      });

      created++;
    } catch {
      skipped++;
    }
  }

  return NextResponse.json({ created, skipped });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { contactId } = await req.json();

  await prisma.leadListContact.deleteMany({
    where: { leadListId: id, contactId },
  });

  return NextResponse.json({ success: true });
}
