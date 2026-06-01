import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const quotation = await prisma.quotation.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      enquiry: true,
      items: { include: { product: true } },
      purchaseOrder: true,
      workOrder: { include: { items: { include: { product: true } } } },
      dispatches: {
        include: {
          items: { include: { product: true } },
          commercialInvoice: { select: { invoiceNo: true, id: true } },
        },
        orderBy: { dispatchDate: "desc" },
      },
    },
  });

  if (!quotation) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(quotation);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const quotation = await prisma.quotation.findUnique({ where: { id: params.id } });
  if (!quotation) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (quotation.isImmutable) return NextResponse.json({ error: "Document is locked" }, { status: 400 });

  const body = await req.json();
  const updated = await prisma.quotation.update({
    where: { id: params.id },
    data: body,
    include: { customer: true, items: { include: { product: true } } },
  });

  return NextResponse.json(updated);
}
