import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const invoice = await prisma.commercialInvoice.findUnique({
    where: { id: params.id },
    include: {
      customer: true,
      dispatch: { include: { items: { include: { product: true } } } },
      quotation: { include: { items: { include: { product: true } } } },
      items: { include: { product: true } },
      advLicenseUsages: { include: { license: { select: { licenseNumber: true } } } },
    },
  });

  if (!invoice) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(invoice);
}
