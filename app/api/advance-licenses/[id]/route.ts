import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const license = await prisma.advanceLicense.findUnique({
    where: { id: params.id },
    include: {
      products: { include: { product: true } },
      usages: { include: { invoice: { select: { invoiceNo: true, invoiceDate: true } } }, orderBy: { usedAt: "desc" } },
    },
  });

  if (!license) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(license);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { issueDate, expiryDate, ...rest } = body;
  const license = await prisma.advanceLicense.update({
    where: { id: params.id },
    data: {
      ...rest,
      ...(issueDate && { issueDate: new Date(issueDate) }),
      ...(expiryDate && { expiryDate: new Date(expiryDate) }),
    },
  });
  return NextResponse.json(license);
}
