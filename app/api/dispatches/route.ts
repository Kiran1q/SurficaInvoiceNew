import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDocumentNumber } from "@/lib/doc-numbers";
import { z } from "zod";

const schema = z.object({
  quotationId: z.string(),
  dispatchDate: z.string(),
  containerNo: z.string().optional(),
  sealNo: z.string().optional(),
  packageCount: z.number().int().optional().nullable(),
  grossWeight: z.number().optional().nullable(),
  netWeight: z.number().optional().nullable(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().positive(),
    unit: z.string().default("SHEETS"),
    sqm: z.number().optional().nullable(),
    netWeight: z.number().optional().nullable(),
    grossWeight: z.number().optional().nullable(),
  })).min(1),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";

  const dispatches = await prisma.dispatch.findMany({
    where: {
      AND: [
        search ? {
          OR: [
            { dispatchNo: { contains: search } },
            { containerNo: { contains: search } },
            { quotation: { customer: { companyName: { contains: search } } } },
          ],
        } : {},
        status ? { status } : {},
      ],
    },
    orderBy: { dispatchDate: "desc" },
    include: {
      quotation: {
        include: { customer: { select: { companyName: true, country: true } } },
      },
      items: { include: { product: { select: { productCode: true, productName: true } } } },
      commercialInvoice: { select: { invoiceNo: true, id: true } },
    },
  });

  return NextResponse.json(dispatches);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { items, dispatchDate, ...data } = parsed.data;
  const dispatchNo = await generateDocumentNumber("DISPATCH");

  const dispatch = await prisma.dispatch.create({
    data: {
      ...data,
      dispatchNo,
      dispatchDate: new Date(dispatchDate),
      status: "DISPATCHED",
      items: { create: items },
    },
    include: {
      quotation: { include: { customer: true } },
      items: { include: { product: true } },
    },
  });

  return NextResponse.json(dispatch, { status: 201 });
}
