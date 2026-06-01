import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
    include: {
      enquiries: { orderBy: { createdAt: "desc" }, take: 20 },
      quotations: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          items: { include: { product: true } },
          workOrder: { select: { id: true, status: true, createdAt: true } },
          dispatches: { select: { id: true, dispatchNo: true, dispatchDate: true } },
        },
      },
      commercialInvoices: { orderBy: { invoiceDate: "desc" }, take: 20 },
      customerPricing: {
        include: {
          product: { select: { productCode: true, productName: true, finish: true, thickness: true } },
          history: { orderBy: { createdAt: "desc" }, take: 5 },
        },
      },
    },
  });

  if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(customer);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const customer = await prisma.customer.update({ where: { id: params.id }, data: body });
  return NextResponse.json(customer);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const force = searchParams.get("force") === "true";

  const counts = await prisma.customer.findUnique({
    where: { id: params.id },
    include: { _count: { select: { enquiries: true, quotations: true, commercialInvoices: true } } },
  });
  if (!counts) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const total = counts._count.enquiries + counts._count.quotations + counts._count.commercialInvoices;
  if (total > 0 && !force) {
    return NextResponse.json({
      error: "linked",
      counts: { enquiries: counts._count.enquiries, quotations: counts._count.quotations, invoices: counts._count.commercialInvoices },
    }, { status: 409 });
  }

  await prisma.customer.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
