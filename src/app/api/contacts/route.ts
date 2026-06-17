import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') ?? '';
  const listId = searchParams.get('listId');

  const contacts = await prisma.contact.findMany({
    where: {
      ...(search && {
        OR: [
          { name: { contains: search } },
          { phone: { contains: search } },
          { email: { contains: search } },
        ],
      }),
      ...(listId && {
        leadListContacts: { some: { leadListId: listId } },
      }),
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  return NextResponse.json(contacts);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, phone, email, tags, variables, listId } = body;

  if (!name || !phone) {
    return NextResponse.json({ error: 'name and phone are required' }, { status: 400 });
  }

  const contact = await prisma.contact.upsert({
    where: { phone },
    update: { name, email, tags: tags ?? [], variables: variables ?? {} },
    create: {
      name,
      phone,
      email,
      tags: tags ?? [],
      variables: variables ?? {},
    },
  });

  if (listId) {
    await prisma.leadListContact.upsert({
      where: { leadListId_contactId: { leadListId: listId, contactId: contact.id } },
      update: {},
      create: { leadListId: listId, contactId: contact.id },
    });
  }

  return NextResponse.json(contact, { status: 201 });
}
