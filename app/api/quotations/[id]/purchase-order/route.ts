import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { poNumber, date } = await req.json();
  if (!poNumber) return NextResponse.json({ error: "poNumber required" }, { status: 400 });

  const po = await prisma.purchaseOrder.upsert({
    where: { quotationId: params.id },
    update: { poNumber, date: new Date(date) },
    create: { quotationId: params.id, poNumber, date: new Date(date) },
  });

  return NextResponse.json(po);
}
