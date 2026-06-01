import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  productCode: z.string().min(1),
  designNumber: z.string().optional(),
  productName: z.string().min(1),
  finish: z.string().optional(),
  thickness: z.string().optional(),
  size: z.string().optional(),
  hsCode: z.string().optional(),
  sheetDimensions: z.string().optional(),
  sqmPerSheet: z.number().optional().nullable(),
  weightPerSheet: z.number().optional().nullable(),
  category: z.string().optional(),
  status: z.string().default("ACTIVE"),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const activeOnly = searchParams.get("active") === "true";

  const products = await prisma.product.findMany({
    where: {
      AND: [
        activeOnly ? { status: "ACTIVE" } : {},
        search ? {
          OR: [
            { productCode: { contains: search } },
            { productName: { contains: search } },
            { designNumber: { contains: search } },
            { category: { contains: search } },
          ],
        } : {},
      ],
    },
    orderBy: { productCode: "asc" },
  });

  return NextResponse.json(products);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const product = await prisma.product.create({ data: parsed.data });
  return NextResponse.json(product, { status: 201 });
}
