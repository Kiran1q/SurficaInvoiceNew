"use client";

import { useQuery } from "@tanstack/react-query";
import { formatDate, formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  FileText,
  AlertTriangle,
  Receipt,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

async function fetchDashboard() {
  const res = await fetch("/api/dashboard");
  return res.json();
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard });

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-48" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 bg-slate-200 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const stats = data?.stats ?? {};
  const licenseWarnings = data?.licenseWarnings ?? [];
  const recentQuotations = data?.recentQuotations ?? [];
  const recentInvoices = data?.recentInvoices ?? [];

  const pipeline = [
    {
      label: "Enquiries",
      sublabel: "Open",
      count: stats.activeEnquiries ?? 0,
      href: "/enquiries",
      color: "bg-blue-50 text-blue-700 border-blue-200",
      countColor: "text-blue-700",
    },
    {
      label: "Proforma Invoices",
      sublabel: "In Draft / Sent",
      count: stats.pendingQuotations ?? 0,
      href: "/quotations",
      color: "bg-violet-50 text-violet-700 border-violet-200",
      countColor: "text-violet-700",
    },
    {
      label: "Work Orders",
      sublabel: "Active",
      count: stats.activeWorkOrders ?? 0,
      href: "/work-orders",
      color: "bg-amber-50 text-amber-700 border-amber-200",
      countColor: "text-amber-700",
    },
    {
      label: "Dispatches",
      sublabel: "Awaiting Invoice",
      count: stats.pendingDispatches ?? 0,
      href: "/dispatches",
      color: "bg-orange-50 text-orange-700 border-orange-200",
      countColor: "text-orange-700",
    },
    {
      label: "Invoices",
      sublabel: "Total raised",
      count: stats.totalInvoices ?? 0,
      href: "/invoices",
      color: "bg-green-50 text-green-700 border-green-200",
      countColor: "text-green-700",
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Operations Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      {/* Pipeline flow */}
      <div>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Export Pipeline</p>
        <div className="flex items-stretch gap-0">
          {pipeline.map((stage, idx) => (
              <div key={stage.label} className="flex items-center flex-1 min-w-0">
                <Link href={stage.href} className={`flex-1 border rounded-xl p-4 hover:shadow-sm transition-shadow ${stage.color} min-w-0`}>
                  <p className={`text-3xl font-bold tabular-nums ${stage.countColor}`}>{stage.count}</p>
                  <p className="text-xs font-semibold mt-2 truncate">{stage.label}</p>
                  <p className="text-[11px] mt-0.5 opacity-60 truncate">{stage.sublabel}</p>
                </Link>
                {idx < pipeline.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-slate-300 shrink-0 mx-1" />
                )}
              </div>
            ))}
        </div>
      </div>

      {/* License warnings + tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Quotations */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  <CardTitle className="text-sm font-semibold">Recent Quotations / PIs</CardTitle>
                </div>
                <Link href="/quotations" className="text-xs text-blue-600 hover:underline">View all</Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">Doc No.</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Customer</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Type</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Status</th>
                    <th className="px-5 py-2.5 text-right text-xs font-medium text-slate-500">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentQuotations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-400">No quotations yet</td>
                    </tr>
                  ) : (
                    recentQuotations.map((q: Record<string, unknown>) => (
                      <tr key={q.id as string} className="border-b last:border-0 hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono text-xs font-medium text-blue-700">
                          <a href={`/quotations/${q.id}`}>{q.quotationNo as string}</a>
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          {(q.customer as Record<string, string>)?.companyName}
                        </td>
                        <td className="px-3 py-3">
                          <span className="text-xs font-medium bg-slate-100 px-2 py-0.5 rounded-full">
                            {q.type as string}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={q.status as string} />
                        </td>
                        <td className="px-5 py-3 text-right text-slate-500 text-xs">
                          {formatDate(q.createdAt as string)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {/* License Warnings */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <CardTitle className="text-sm font-semibold">License Alerts</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {licenseWarnings.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">All licenses healthy</p>
              ) : (
                licenseWarnings.map((lic: Record<string, unknown>) => {
                  const products = (lic.products as Array<Record<string, number>>) ?? [];
                  const totalAllowed = products.reduce((s: number, p) => s + p.allowedQuantity, 0);
                  const totalUsed = products.reduce((s: number, p) => s + p.utilizedQty, 0);
                  const pct = totalAllowed > 0 ? (totalUsed / totalAllowed) * 100 : 0;
                  const daysLeft = Math.ceil(
                    (new Date(lic.expiryDate as string).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                  );
                  return (
                    <div key={lic.id as string} className="p-3 bg-amber-50 rounded-lg border border-amber-100">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-xs font-medium text-slate-700">{lic.licenseNumber as string}</p>
                        <p className="text-xs text-amber-700">{daysLeft}d left</p>
                      </div>
                      <Progress value={pct} className="h-1.5 bg-amber-200 [&>div]:bg-amber-500" />
                      <p className="text-xs text-slate-500 mt-1">{pct.toFixed(0)}% utilized</p>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Recent invoices */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Recent Invoices</CardTitle>
                <Link href="/invoices" className="text-xs text-blue-600 hover:underline">View all</Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 p-0">
              {recentInvoices.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center px-5">No invoices yet</p>
              ) : (
                recentInvoices.map((inv: Record<string, unknown>) => (
                  <div key={inv.id as string} className="flex items-center justify-between px-5 py-2.5 border-b last:border-0">
                    <div>
                      <p className="text-xs font-mono font-medium text-blue-700">
                        <a href={`/invoices/${inv.id}`}>{inv.invoiceNo as string}</a>
                      </p>
                      <p className="text-xs text-slate-500">
                        {(inv.customer as Record<string, string>)?.companyName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-slate-700">
                        {formatCurrency((inv.totalCIF as number) ?? 0, inv.currency as string)}
                      </p>
                      <p className="text-xs text-slate-400">{formatDate(inv.invoiceDate as string)}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
