import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateDocumentNumber } from "@/lib/doc-numbers";
import { z } from "zod";

const schema = z.object({
  quotationId: z.string(),
  deadline: z.string().optional().nullable(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().positive(),
    unit: z.string().default("SHEETS"),
    instructions: z.string().optional(),
  })).min(1),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? "";

  const workOrders = await prisma.workOrder.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    include: {
      quotation: {
        include: { customer: { select: { companyName: true } } },
      },
      items: { include: { product: true } },
    },
  });

  return NextResponse.json(workOrders);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { items, deadline, ...data } = parsed.data;
  const workOrderNo = await generateDocumentNumber("WORKORDER");

  const wo = await prisma.workOrder.create({
    data: {
      ...data,
      workOrderNo,
      deadline: deadline ? new Date(deadline) : null,
      items: { create: items },
    },
    include: {
      quotation: { include: { customer: true } },
      items: { include: { product: true } },
    },
  });

  // Update quotation status
  await prisma.quotation.update({
    where: { id: data.quotationId },
    data: { status: "APPROVED" },
  });

  return NextResponse.json(wo, { status: 201 });
}
