import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateProformaInvoicePDF } from "@/lib/pdf";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const quotation = await prisma.quotation.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      items: { include: { product: true } },
    },
  });

  if (!quotation) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pdfData = {
    quotationNo: quotation.quotationNo,
    version: quotation.version,
    createdAt: quotation.createdAt,
    validityDate: quotation.validityDate,
    paymentTerms: quotation.paymentTerms,
    incoterms: quotation.incoterms,
    portOfLoading: quotation.portOfLoading,
    portOfDischarge: quotation.portOfDischarge,
    currency: quotation.currency,
    freightAmount: quotation.freightAmount,
    insuranceAmount: quotation.insuranceAmount,
    notes: quotation.notes,
    customer: {
      companyName: quotation.customer.companyName,
      contactPerson: quotation.customer.contactPerson,
      address: quotation.customer.address,
      country: quotation.customer.country,
      email: quotation.customer.email,
      phone: quotation.customer.phone,
    },
    items: quotation.items.map((item) => ({
      productCode: item.product.productCode,
      designNumber: item.product.designNumber,
      productName: item.product.productName,
      finish: item.product.finish,
      thickness: item.product.thickness,
      hsCode: item.product.hsCode,
      quantity: item.quantity,
      unit: item.unit,
      sqmPerSheet: item.sqmPerSheet,
      totalSqm: item.totalSqm,
      netWeight: item.netWeight,
      pricePerUnit: item.pricePerUnit,
      totalValue: item.quantity * item.pricePerUnit,
    })),
  };

  const pdfBuffer = generateProformaInvoicePDF(pdfData);

  return new NextResponse(pdfBuffer.buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="ProformaInvoice_${quotation.customer.companyName.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date(quotation.createdAt).toISOString().split("T")[0]}_${quotation.quotationNo.replace(/\//g, "-")}.pdf"`,
    },
  });
}
