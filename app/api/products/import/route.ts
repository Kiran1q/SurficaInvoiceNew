import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File;
  if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const wb = XLSX.read(buffer, { type: "buffer" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws) as Record<string, unknown>[];

  if (!rows.length) return NextResponse.json({ error: "Empty file" }, { status: 400 });

  const results = { created: 0, updated: 0, errors: [] as string[] };

  for (const row of rows) {
    const productCode = String(row["Product Code"] ?? row["productCode"] ?? "").trim();
    if (!productCode) { results.errors.push(`Row missing Product Code`); continue; }

    const productName = String(row["Product Name"] ?? row["productName"] ?? "").trim();
    if (!productName) { results.errors.push(`Row ${productCode}: missing Product Name`); continue; }

    const data = {
      productCode,
      productName,
      designNumber: String(row["Design Number"] ?? row["designNumber"] ?? "").trim() || undefined,
      finish: String(row["Finish"] ?? row["finish"] ?? "").trim() || undefined,
      thickness: String(row["Thickness"] ?? row["thickness"] ?? "").trim() || undefined,
      size: String(row["Size"] ?? row["size"] ?? "").trim() || undefined,
      hsCode: String(row["HS Code"] ?? row["hsCode"] ?? "").trim() || undefined,
      sheetDimensions: String(row["Sheet Dimensions"] ?? row["sheetDimensions"] ?? "").trim() || undefined,
      sqmPerSheet: row["Sqm Per Sheet"] || row["sqmPerSheet"] ? Number(row["Sqm Per Sheet"] ?? row["sqmPerSheet"]) : undefined,
      weightPerSheet: row["Weight Per Sheet"] || row["weightPerSheet"] ? Number(row["Weight Per Sheet"] ?? row["weightPerSheet"]) : undefined,
      category: String(row["Category"] ?? row["category"] ?? "").trim() || undefined,
      status: String(row["Status"] ?? row["status"] ?? "ACTIVE").trim() || "ACTIVE",
    };

    try {
      const existing = await prisma.product.findUnique({ where: { productCode } });
      if (existing) {
        await prisma.product.update({ where: { productCode }, data });
        results.updated++;
      } else {
        await prisma.product.create({ data });
        results.created++;
      }
    } catch (e) {
      results.errors.push(`Row ${productCode}: ${(e as Error).message}`);
    }
  }

  return NextResponse.json(results);
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Return template
  const template = [
    {
      "Product Code": "SURF-001",
      "Product Name": "Ceramic Floor Tile 600x600",
      "Design Number": "DES-001",
      "Finish": "Matt",
      "Thickness": "10mm",
      "Size": "600x600",
      "HS Code": "69072100",
      "Sheet Dimensions": "600x600mm",
      "Sqm Per Sheet": 0.36,
      "Weight Per Sheet": 5.4,
      "Category": "Floor Tiles",
      "Status": "ACTIVE",
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(template);
  ws["!cols"] = Array(12).fill({ wch: 20 });
  XLSX.utils.book_append_sheet(wb, ws, "Products");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=\"ProductImportTemplate.xlsx\"",
    },
  });
}
