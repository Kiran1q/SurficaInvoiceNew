import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const pricing = await prisma.customerPricing.findMany({
    where: { customerId: params.id },
    include: {
      product: { select: { productCode: true, productName: true, finish: true, thickness: true } },
      history: { orderBy: { createdAt: "desc" }, take: 10 },
    },
    orderBy: { product: { productCode: "asc" } },
  });

  return NextResponse.json(pricing);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { productId, price, currency } = body;
  const userEmail = (await getServerSession(authOptions))?.user?.email ?? "system";

  if (!productId || price == null) {
    return NextResponse.json({ error: "productId and price are required" }, { status: 400 });
  }

  const newPrice = parseFloat(price);

  // Check existing price for history
  const existing = await prisma.customerPricing.findUnique({
    where: { customerId_productId: { customerId: params.id, productId } },
  });

  const pricing = await prisma.customerPricing.upsert({
    where: { customerId_productId: { customerId: params.id, productId } },
    update: { price: newPrice, currency: currency || "USD" },
    create: { customerId: params.id, productId, price: newPrice, currency: currency || "USD" },
    include: { product: { select: { productCode: true, productName: true } } },
  });

  // Record history
  await prisma.customerPricingHistory.create({
    data: {
      pricingId: pricing.id,
      oldPrice: existing?.price ?? null,
      newPrice,
      currency: currency || "USD",
      changedBy: userEmail,
    },
  });

  return NextResponse.json(pricing);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { productId } = await req.json();

  await prisma.customerPricing.delete({
    where: { customerId_productId: { customerId: params.id, productId } },
  });

  return NextResponse.json({ ok: true });
}
