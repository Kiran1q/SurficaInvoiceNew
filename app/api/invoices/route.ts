import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDocumentNumber } from "@/lib/doc-numbers";
import { z } from "zod";

const schema = z.object({
  customerId: z.string(),
  quotationId: z.string().optional().nullable(),
  dispatchId: z.string().optional().nullable(),
  invoiceDate: z.string(),
  consignee: z.string().optional(),
  notifyParty: z.string().optional(),
  countryOfOrigin: z.string().default("India"),
  portOfLoading: z.string().optional(),
  portOfDischarge: z.string().optional(),
  vesselDetails: z.string().optional(),
  paymentTerms: z.string().optional(),
  currency: z.string().default("USD"),
  freightAmount: z.number().default(0),
  insuranceAmount: z.number().default(0),
  advLicenseRefs: z.string().optional(),
  declarations: z.string().optional(),
  bankName: z.string().optional(),
  bankAcctName: z.string().optional(),
  bankAcctNo: z.string().optional(),
  swiftCode: z.string().optional(),
  bankBranch: z.string().optional(),
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().positive(),
    unit: z.string().default("SHEETS"),
    sqm: z.number().optional().nullable(),
    netWeight: z.number().optional().nullable(),
    grossWeight: z.number().optional().nullable(),
    pricePerSqm: z.number().optional().nullable(),
    totalValue: z.number().optional().nullable(),
  })).min(1),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";

  const invoices = await prisma.commercialInvoice.findMany({
    where: search ? {
      OR: [
        { invoiceNo: { contains: search } },
        { customer: { companyName: { contains: search } } },
      ],
    } : {},
    orderBy: { invoiceDate: "desc" },
    include: {
      customer: { select: { companyName: true, country: true } },
      dispatch: { select: { dispatchNo: true, containerNo: true } },
      items: { include: { product: { select: { productCode: true, productName: true } } } },
    },
  });

  return NextResponse.json(invoices);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { items, invoiceDate, ...data } = parsed.data;

  const totalFOB = items.reduce((sum, item) => sum + (item.totalValue ?? 0), 0);
  const totalCIF = totalFOB + data.freightAmount + data.insuranceAmount;
  const invoiceNo = await generateDocumentNumber("INVOICE");

  const invoice = await prisma.commercialInvoice.create({
    data: {
      ...data,
      invoiceNo,
      invoiceDate: new Date(invoiceDate),
      totalFOB,
      totalCIF,
      isImmutable: true,
      items: { create: items },
    },
    include: {
      customer: true,
      dispatch: true,
      items: { include: { product: true } },
    },
  });

  // Auto-sync advance license utilization per product
  if (data.advLicenseRefs) {
    const licenseNos = data.advLicenseRefs.split(",").map((s: string) => s.trim()).filter(Boolean);
    for (const licNo of licenseNos) {
      const license = await prisma.advanceLicense.findFirst({
        where: { licenseNumber: licNo },
        include: { products: true },
      });
      if (!license) continue;

      for (const invoiceItem of items) {
        const sqmUsed = invoiceItem.sqm ?? 0;
        if (sqmUsed <= 0) continue;

        // Record usage
        await prisma.advanceLicenseUsage.create({
          data: {
            licenseId: license.id,
            invoiceId: invoice.id,
            productId: invoiceItem.productId,
            quantity: sqmUsed,
            unit: "SQM",
          },
        });

        // Update per-product utilized qty on the license
        const licProd = license.products.find((p) => p.productId === invoiceItem.productId);
        if (licProd) {
          await prisma.advanceLicenseProduct.update({
            where: { id: licProd.id },
            data: { utilizedQty: { increment: sqmUsed } },
          });
        } else {
          // No specific product match — update total via first product (fallback)
          const first = license.products[0];
          if (first) {
            await prisma.advanceLicenseProduct.update({
              where: { id: first.id },
              data: { utilizedQty: { increment: sqmUsed } },
            });
          }
        }
      }
    }
  }

  return NextResponse.json(invoice, { status: 201 });
}
