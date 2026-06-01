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
  const status = searchParams.get("status") ?? "";

  const enquiries = await prisma.enquiry.findMany({
    where: {
      AND: [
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
      customer: true,
      items: { include: { product: true } },
    },
  });

  const rows: Record<string, unknown>[] = [];
  for (const enq of enquiries) {
    if (enq.items.length === 0) {
      rows.push({
        "Enquiry No.": enq.enquiryNo,
        "Customer": enq.customer.companyName,
        "Country": enq.customer.country,
        "Status": enq.status,
        "Product Code": "",
        "Product Name": "",
        "Quantity": "",
        "Unit": "",
        "Notes": enq.notes ?? "",
        "Date": new Date(enq.createdAt).toLocaleDateString("en-IN"),
      });
    } else {
      for (const item of enq.items) {
        rows.push({
          "Enquiry No.": enq.enquiryNo,
          "Customer": enq.customer.companyName,
          "Country": enq.customer.country,
          "Status": enq.status,
          "Product Code": item.product.productCode,
          "Product Name": item.product.productName,
          "Quantity": item.quantity,
          "Unit": item.unit,
          "Notes": enq.notes ?? "",
          "Date": new Date(enq.createdAt).toLocaleDateString("en-IN"),
        });
      }
    }
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 15 }, { wch: 28 }, { wch: 15 }, { wch: 14 },
    { wch: 15 }, { wch: 30 }, { wch: 10 }, { wch: 10 }, { wch: 35 }, { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Enquiries");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Enquiries_${new Date().toISOString().split("T")[0]}.xlsx"`,
    },
  });
}
