import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dispatch = await prisma.dispatch.findUnique({
    where: { id: params.id },
    include: {
      quotation: {
        include: {
          customer: true,
          items: { include: { product: true } },
        },
      },
      items: { include: { product: true } },
      commercialInvoice: true,
    },
  });

  if (!dispatch) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(dispatch);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const dispatch = await prisma.dispatch.update({ where: { id: params.id }, data: body });
  return NextResponse.json(dispatch);
}
