import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDocumentNumber } from "@/lib/doc-numbers";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const original = await prisma.quotation.findUnique({
    where: { id: params.id },
    include: { items: true },
  });

  if (!original) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Lock original
  await prisma.quotation.update({
    where: { id: params.id },
    data: { isImmutable: true, status: "REVISED" },
  });

  // Generate new doc number
  const prefix = original.type === "PI" ? "PI" : "QUOTATION";
  const newNo = await generateDocumentNumber(prefix);
  const body = await req.json().catch(() => ({}));

  // Create new version
  const revised = await prisma.quotation.create({
    data: {
      quotationNo: newNo,
      version: original.version + 1,
      type: original.type,
      customerId: original.customerId,
      enquiryId: original.enquiryId,
      validityDate: original.validityDate,
      paymentTerms: original.paymentTerms,
      incoterms: original.incoterms,
      portOfLoading: original.portOfLoading,
      portOfDischarge: original.portOfDischarge,
      currency: original.currency,
      freightAmount: original.freightAmount,
      insuranceAmount: original.insuranceAmount,
      notes: body.notes ?? original.notes,
      status: "DRAFT",
      parentId: original.id,
      items: {
        create: original.items.map(({ id: _id, quotationId: _qid, ...item }) => item),
      },
    },
    include: { customer: true, items: { include: { product: true } } },
  });

  return NextResponse.json(revised, { status: 201 });
}
