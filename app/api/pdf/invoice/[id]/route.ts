import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateCommercialInvoicePDF } from "@/lib/pdf";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const invoice = await prisma.commercialInvoice.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      dispatch: true,
      items: { include: { product: true } },
    },
  });

  if (!invoice) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pdfData = {
    invoiceNo: invoice.invoiceNo,
    invoiceDate: invoice.invoiceDate,
    paymentTerms: invoice.paymentTerms,
    countryOfOrigin: invoice.countryOfOrigin,
    portOfLoading: invoice.portOfLoading,
    portOfDischarge: invoice.portOfDischarge,
    vesselDetails: invoice.vesselDetails,
    currency: invoice.currency,
    freightAmount: invoice.freightAmount,
    insuranceAmount: invoice.insuranceAmount,
    totalFOB: invoice.totalFOB,
    totalCIF: invoice.totalCIF,
    advLicenseRefs: invoice.advLicenseRefs,
    declarations: invoice.declarations,
    buyerOrderNo: invoice.buyerOrderNo,
    lcIssuingBank: invoice.lcIssuingBank,
    lcReferenceNo: invoice.lcReferenceNo,
    finalDestination: invoice.finalDestination,
    placeOfReceipt: invoice.placeOfReceipt,
    consignee: invoice.consignee,
    notifyParty: invoice.notifyParty,
    bankName: invoice.bankName,
    bankAcctName: invoice.bankAcctName,
    bankAcctNo: invoice.bankAcctNo,
    swiftCode: invoice.swiftCode,
    bankBranch: invoice.bankBranch,
    customer: {
      companyName: invoice.customer.companyName,
      contactPerson: invoice.customer.contactPerson,
      address: invoice.customer.address,
      country: invoice.customer.country,
    },
    dispatch: invoice.dispatch
      ? {
          dispatchNo: invoice.dispatch.dispatchNo,
          containerNo: invoice.dispatch.containerNo,
          sealNo: invoice.dispatch.sealNo,
          packageCount: invoice.dispatch.packageCount,
        }
      : null,
    items: invoice.items.map((item) => ({
      productCode: item.product.productCode,
      designNumber: item.product.designNumber,
      productName: item.product.productName,
      finish: item.product.finish,
      thickness: item.product.thickness,
      size: item.product.size,
      hsCode: item.product.hsCode,
      quantity: item.quantity,
      unit: item.unit,
      sqm: item.sqm,
      netWeight: item.netWeight,
      grossWeight: item.grossWeight,
      pricePerUnit: item.pricePerSqm,
      totalValue: item.totalValue,
    })),
  };

  const pdfBuffer = generateCommercialInvoicePDF(pdfData);

  return new NextResponse(pdfBuffer.buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="CommercialInvoice_${invoice.customer.companyName.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date(invoice.invoiceDate).toISOString().split("T")[0]}_${invoice.invoiceNo.replace(/\//g, "-")}.pdf"`,
    },
  });
}
