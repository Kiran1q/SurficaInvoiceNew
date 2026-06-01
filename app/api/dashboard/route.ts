import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [
    activeEnquiries,
    pendingQuotations,
    activeWorkOrders,
    pendingDispatches,
    totalInvoices,
    recentInvoices,
    advanceLicenses,
    recentQuotations,
  ] = await Promise.all([
    prisma.enquiry.count({ where: { status: { in: ["OPEN", "NEGOTIATION"] } } }),
    prisma.quotation.count({ where: { status: { in: ["DRAFT", "SENT"] }, type: "PI" } }),
    prisma.workOrder.count({ where: { status: { in: ["PENDING", "IN_PRODUCTION"] } } }),
    prisma.dispatch.count({ where: { commercialInvoice: null } }),
    prisma.commercialInvoice.count(),
    prisma.commercialInvoice.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { companyName: true } } },
    }),
    prisma.advanceLicense.findMany({
      where: { status: "ACTIVE" },
      include: { products: true },
    }),
    prisma.quotation.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { companyName: true } } },
    }),
  ]);

  // Flag licenses nearing exhaustion or expiry
  const today = new Date();
  const thirtyDays = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
  const licenseWarnings = advanceLicenses.filter((lic) => {
    const isExpiring = new Date(lic.expiryDate) <= thirtyDays;
    const isNearlyExhausted = lic.products.some(
      (p) => p.allowedQuantity > 0 && p.utilizedQty / p.allowedQuantity >= 0.85
    );
    return isExpiring || isNearlyExhausted;
  });

  return NextResponse.json({
    stats: {
      activeEnquiries,
      pendingQuotations,
      activeWorkOrders,
      pendingDispatches,
      totalInvoices,
      totalLicenseWarnings: licenseWarnings.length,
    },
    recentInvoices,
    recentQuotations,
    licenseWarnings,
  });
}
