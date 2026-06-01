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
  const country = searchParams.get("country") ?? "";

  const customers = await prisma.customer.findMany({
    where: {
      AND: [
        search ? {
          OR: [
            { companyName: { contains: search } },
            { contactPerson: { contains: search } },
            { email: { contains: search } },
          ],
        } : {},
        country ? { country } : {},
      ],
    },
    orderBy: { companyName: "asc" },
    include: {
      _count: { select: { enquiries: true, quotations: true, commercialInvoices: true } },
    },
  });

  const rows = customers.map((c) => ({
    "Company Name": c.companyName,
    "Contact Person": c.contactPerson ?? "",
    "Email": c.email ?? "",
    "Phone": c.phone ?? "",
    "Country": c.country,
    "Address": c.address ?? "",
    "Shipping Address": c.shippingAddress ?? "",
    "Currency": c.currency,
    "Payment Terms": c.paymentTerms ?? "",
    "Incoterm Pref": c.incotermPref ?? "",
    "Notes": c.notes ?? "",
    "Enquiries": c._count.enquiries,
    "Quotations/PIs": c._count.quotations,
    "Invoices": c._count.commercialInvoices,
    "Status": c.status,
    "Created": new Date(c.createdAt).toLocaleDateString("en-IN"),
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 30 }, { wch: 20 }, { wch: 25 }, { wch: 15 }, { wch: 15 },
    { wch: 35 }, { wch: 35 }, { wch: 10 }, { wch: 30 }, { wch: 12 },
    { wch: 30 }, { wch: 10 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Customers");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Customers_${new Date().toISOString().split("T")[0]}.xlsx"`,
    },
  });
}
