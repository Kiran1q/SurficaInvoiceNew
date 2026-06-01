import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  companyName: z.string().min(1),
  contactPerson: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  country: z.string().min(1),
  address: z.string().optional(),
  shippingAddress: z.string().optional(),
  paymentTerms: z.string().optional(),
  incotermPref: z.string().optional(),
  notes: z.string().optional(),
  currency: z.string().default("USD"),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const country = searchParams.get("country") ?? "";
  const activeOnly = searchParams.get("active") === "true";

  const customers = await prisma.customer.findMany({
    where: {
      AND: [
        activeOnly ? { status: "ACTIVE" } : {},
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
      _count: {
        select: { enquiries: true, quotations: true, commercialInvoices: true },
      },
    },
  });

  return NextResponse.json(customers);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const customer = await prisma.customer.create({ data: parsed.data });
  return NextResponse.json(customer, { status: 201 });
}
