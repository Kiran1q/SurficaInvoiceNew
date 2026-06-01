import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDispatchNotePDF } from "@/lib/pdf";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dispatch = await prisma.dispatch.findUnique({
    where: { id: params.id },
    include: {
      quotation: { include: { customer: true } },
      items: { include: { product: true } },
    },
  });

  if (!dispatch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const customer = dispatch.quotation.customer;
  const pdfData = {
    dispatchNo: dispatch.dispatchNo,
    dispatchDate: dispatch.dispatchDate,
    containerNo: dispatch.containerNo,
    sealNo: dispatch.sealNo,
    packageCount: dispatch.packageCount,
    grossWeight: dispatch.grossWeight,
    netWeight: dispatch.netWeight,
    notes: dispatch.notes,
    quotationNo: dispatch.quotation.quotationNo,
    customer: {
      companyName: customer.companyName,
      address: customer.address,
      country: customer.country,
      contactPerson: customer.contactPerson,
    },
    items: dispatch.items.map((item) => ({
      productCode: item.product.productCode,
      productName: item.product.productName,
      hsCode: item.product.hsCode,
      quantity: item.quantity,
      unit: item.unit,
      sqm: item.sqm,
      netWeight: item.netWeight,
      grossWeight: item.grossWeight,
    })),
  };

  const pdfBuffer = generateDispatchNotePDF(pdfData);
  const safeCustomer = customer.companyName.replace(/[^a-zA-Z0-9]/g, "_");
  const safeDate = new Date(dispatch.dispatchDate).toISOString().split("T")[0];
  const safeNo = dispatch.dispatchNo.replace(/\//g, "-");

  return new NextResponse(pdfBuffer.buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="DispatchNote_${safeCustomer}_${safeDate}_${safeNo}.pdf"`,
    },
  });
}
