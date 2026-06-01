import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  licenseNumber: z.string().min(1),
  issueDate: z.string(),
  expiryDate: z.string(),
  notes: z.string().optional(),
  products: z.array(z.object({
    productId: z.string(),
    allowedQuantity: z.number().positive(),
    unit: z.string().default("SQM"),
  })).optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const licenses = await prisma.advanceLicense.findMany({
    orderBy: { expiryDate: "asc" },
    include: {
      products: { include: { product: { select: { productCode: true, productName: true } } } },
      _count: { select: { usages: true } },
    },
  });

  // Compute status
  const today = new Date();
  const thirtyDays = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  return NextResponse.json(licenses.map((lic) => {
    const isExpired = new Date(lic.expiryDate) < today;
    const isExpiring = !isExpired && new Date(lic.expiryDate) <= thirtyDays;
    const isExhausted = lic.products.length > 0 &&
      lic.products.every((p) => p.allowedQuantity > 0 && p.utilizedQty >= p.allowedQuantity);

    return {
      ...lic,
      computedStatus: isExpired ? "EXPIRED" : isExhausted ? "EXHAUSTED" : isExpiring ? "EXPIRING" : "ACTIVE",
    };
  }));
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { products, issueDate, expiryDate, ...data } = parsed.data;

  const license = await prisma.advanceLicense.create({
    data: {
      ...data,
      issueDate: new Date(issueDate),
      expiryDate: new Date(expiryDate),
      products: products ? { create: products } : undefined,
    },
    include: { products: { include: { product: true } } },
  });

  return NextResponse.json(license, { status: 201 });
}
