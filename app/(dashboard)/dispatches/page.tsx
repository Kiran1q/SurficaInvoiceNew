"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

export default function DispatchesPage() {
  const [search, setSearch] = useState("");

  const { data: dispatches = [], isLoading } = useQuery({
    queryKey: ["dispatches", search],
    queryFn: () => fetch(`/api/dispatches?search=${encodeURIComponent(search)}`).then((r) => r.json()),
  });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Dispatch Notes</h1>
          <p className="text-sm text-slate-500">{dispatches.length} dispatches</p>
        </div>
        <div className="flex gap-2">
          <a href={`/api/dispatches/export?search=${encodeURIComponent(search)}`} className="inline-flex">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="w-4 h-4" /> Export Excel
            </Button>
          </a>
          <Link href="/dispatches/new">
            <Button size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" /> New Dispatch
            </Button>
          </Link>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input placeholder="Search by dispatch no, container..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Dispatch No.</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Customer</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">PI Ref</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Date</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Container</th>
              <th className="px-3 py-3 text-right text-xs font-medium text-slate-500">Pkgs</th>
              <th className="px-3 py-3 text-right text-xs font-medium text-slate-500">Gross Wt</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Invoice</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="px-5 py-12 text-center text-slate-400">Loading...</td></tr>
            ) : dispatches.length === 0 ? (
              <tr><td colSpan={8} className="px-5 py-12 text-center text-slate-400">No dispatches found</td></tr>
            ) : (
              dispatches.map((d: Record<string, unknown>) => (
                <tr key={d.id as string} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-700">
                    <Link href={`/dispatches/${d.id as string}`} className="hover:underline">
                      {d.dispatchNo as string}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-slate-800">
                      {((d.quotation as Record<string, Record<string, string>>)?.customer?.companyName)}
                    </p>
                    <p className="text-xs text-slate-400">
                      {((d.quotation as Record<string, Record<string, string>>)?.customer?.country)}
                    </p>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-500">
                    <Link href={`/quotations/${(d.quotation as Record<string, string>)?.id}`} className="hover:text-blue-700">
                      {(d.quotation as Record<string, string>)?.quotationNo}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{formatDate(d.dispatchDate as string)}</td>
                  <td className="px-3 py-3 font-mono text-xs">{(d.containerNo as string) || "—"}</td>
                  <td className="px-3 py-3 text-right">{(d.packageCount as number) || "—"}</td>
                  <td className="px-3 py-3 text-right text-slate-600">
                    {d.grossWeight ? `${(d.grossWeight as number).toFixed(0)} kg` : "—"}
                  </td>
                  <td className="px-3 py-3">
                    {(d.commercialInvoice as Record<string, string>) ? (
                      <Link href={`/invoices/${(d.commercialInvoice as Record<string, string>).id}`}
                        className="font-mono text-xs text-blue-700 hover:underline">
                        {(d.commercialInvoice as Record<string, string>).invoiceNo}
                      </Link>
                    ) : (
                      <Link href={`/invoices/new?dispatchId=${d.id}&quotationId=${(d.quotation as Record<string, string>)?.id}`}
                        className="text-xs text-green-700 hover:underline">
                        Generate →
                      </Link>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
