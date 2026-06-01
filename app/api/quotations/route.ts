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
  pricePerUnit: z.number().min(0),
  sqmPerSheet: z.number().optional().nullable(),
  totalSqm: z.number().optional().nullable(),
  netWeight: z.number().optional().nullable(),
});

const schema = z.object({
  type: z.enum(["QUOTATION", "PI"]).default("QUOTATION"),
  customerId: z.string(),
  enquiryId: z.string().optional().nullable(),
  validityDate: z.string().optional().nullable(),
  paymentTerms: z.string().optional(),
  incoterms: z.string().optional(),
  portOfLoading: z.string().optional(),
  portOfDischarge: z.string().optional(),
  currency: z.string().default("USD"),
  freightAmount: z.number().default(0),
  insuranceAmount: z.number().default(0),
  notes: z.string().optional(),
  status: z.string().default("DRAFT"),
  items: z.array(itemSchema).min(1),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const type = searchParams.get("type") ?? "";
  const status = searchParams.get("status") ?? "";
  const customerId = searchParams.get("customerId") ?? "";

  const quotations = await prisma.quotation.findMany({
    where: {
      AND: [
        search ? {
          OR: [
            { quotationNo: { contains: search } },
            { customer: { companyName: { contains: search } } },
          ],
        } : {},
        type ? { type } : {},
        status ? { status } : {},
        customerId ? { customerId } : {},
      ],
    },
    orderBy: [{ createdAt: "desc" }],
    include: {
      customer: { select: { companyName: true, country: true, currency: true } },
      items: { include: { product: { select: { productCode: true, productName: true } } } },
      purchaseOrder: { select: { poNumber: true } },
      _count: { select: { dispatches: true } },
    },
  });

  return NextResponse.json(quotations);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { items, ...data } = parsed.data;
  const prefix = data.type === "PI" ? "PI" : "QUOTATION";
  const quotationNo = await generateDocumentNumber(prefix);

  const quotation = await prisma.quotation.create({
    data: {
      ...data,
      quotationNo,
      version: 1,
      validityDate: data.validityDate ? new Date(data.validityDate) : null,
      items: { create: items },
    },
    include: {
      customer: true,
      items: { include: { product: true } },
    },
  });

  // Mark enquiry as converted if linked
  if (data.enquiryId) {
    await prisma.enquiry.update({
      where: { id: data.enquiryId },
      data: { status: "CONVERTED" },
    });
  }

  return NextResponse.json(quotation, { status: 201 });
}
