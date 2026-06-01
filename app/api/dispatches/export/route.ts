import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";

  const dispatches = await prisma.dispatch.findMany({
    where: {
      AND: [
        search ? {
          OR: [
            { dispatchNo: { contains: search } },
            { quotation: { customer: { companyName: { contains: search } } } },
          ],
        } : {},
        from ? { dispatchDate: { gte: new Date(from) } } : {},
        to ? { dispatchDate: { lte: new Date(to) } } : {},
      ],
    },
    orderBy: { dispatchDate: "desc" },
    include: {
      quotation: { include: { customer: true } },
      items: { include: { product: true } },
      commercialInvoice: { select: { invoiceNo: true } },
    },
  });

  const rows: Record<string, unknown>[] = [];
  for (const d of dispatches) {
    const customer = d.quotation.customer;
    for (const item of d.items) {
      rows.push({
        "Dispatch No.": d.dispatchNo,
        "Dispatch Date": new Date(d.dispatchDate).toLocaleDateString("en-IN"),
        "PI Reference": d.quotation.quotationNo,
        "Customer": customer.companyName,
        "Country": customer.country,
        "Container No.": d.containerNo ?? "",
        "Seal No.": d.sealNo ?? "",
        "No. of Packages": d.packageCount ?? "",
        "Dispatch Gross Wt (kg)": d.grossWeight ?? "",
        "Dispatch Net Wt (kg)": d.netWeight ?? "",
        "Product Code": item.product.productCode,
        "Product Name": item.product.productName,
        "Qty": item.quantity,
        "Unit": item.unit,
        "Sq.M": item.sqm ?? "",
        "Net Wt (kg)": item.netWeight ?? "",
        "Gross Wt (kg)": item.grossWeight ?? "",
        "Invoice No.": d.commercialInvoice?.invoiceNo ?? "",
        "Status": d.status,
      });
    }
    if (d.items.length === 0) {
      rows.push({
        "Dispatch No.": d.dispatchNo,
        "Dispatch Date": new Date(d.dispatchDate).toLocaleDateString("en-IN"),
        "PI Reference": d.quotation.quotationNo,
        "Customer": customer.companyName,
        "Country": customer.country,
        "Container No.": d.containerNo ?? "",
        "Seal No.": d.sealNo ?? "",
        "No. of Packages": d.packageCount ?? "",
        "Dispatch Gross Wt (kg)": d.grossWeight ?? "",
        "Dispatch Net Wt (kg)": d.netWeight ?? "",
        "Product Code": "",
        "Product Name": "",
        "Qty": "",
        "Unit": "",
        "Sq.M": "",
        "Net Wt (kg)": "",
        "Gross Wt (kg)": "",
        "Invoice No.": d.commercialInvoice?.invoiceNo ?? "",
        "Status": d.status,
      });
    }
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 26 }, { wch: 14 },
    { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 18 },
    { wch: 16 }, { wch: 28 }, { wch: 8 }, { wch: 8 }, { wch: 10 },
    { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Dispatch Report");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="DispatchReport_${new Date().toISOString().split("T")[0]}.xlsx"`,
    },
  });
}
