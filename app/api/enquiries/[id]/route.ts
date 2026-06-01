import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      items: { include: { product: true } },
      quotations: {
        include: { items: { include: { product: true } } },
        orderBy: { version: "desc" },
      },
    },
  });

  if (!enquiry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(enquiry);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const enquiry = await prisma.enquiry.update({ where: { id: params.id }, data: body });
  return NextResponse.json(enquiry);
}
