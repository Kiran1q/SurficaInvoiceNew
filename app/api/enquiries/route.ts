import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDocumentNumber } from "@/lib/doc-numbers";
import { z } from "zod";

const itemSchema = z.object({
  productId: z.string(),
  quantity: z.number().positive(),
  unit: z.string().default("SHEETS"),
  notes: z.string().optional(),
});

const schema = z.object({
  customerId: z.string(),
  notes: z.string().optional(),
  status: z.string().default("OPEN"),
  items: z.array(itemSchema).min(1),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const customerId = searchParams.get("customerId") ?? "";

  const enquiries = await prisma.enquiry.findMany({
    where: {
      AND: [
        customerId ? { customerId } : {},
        search ? {
          OR: [
            { enquiryNo: { contains: search } },
            { customer: { companyName: { contains: search } } },
          ],
        } : {},
        status ? { status } : {},
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { id: true, companyName: true, country: true } },
      items: { include: { product: { select: { productCode: true, productName: true } } } },
      _count: { select: { quotations: true } },
    },
  });

  return NextResponse.json(enquiries);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { items, ...data } = parsed.data;
  const enquiryNo = await generateDocumentNumber("ENQUIRY");

  const enquiry = await prisma.enquiry.create({
    data: {
      ...data,
      enquiryNo,
      items: { create: items },
    },
    include: {
      customer: true,
      items: { include: { product: true } },
    },
  });

  return NextResponse.json(enquiry, { status: 201 });
}
