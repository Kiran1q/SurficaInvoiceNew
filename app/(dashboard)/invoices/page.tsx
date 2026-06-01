"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default function InvoicesPage() {
  const [search, setSearch] = useState("");

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices", search],
    queryFn: () => fetch(`/api/invoices?search=${encodeURIComponent(search)}`).then((r) => r.json()),
  });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Commercial Invoices</h1>
          <p className="text-sm text-slate-500">{invoices.length} invoices</p>
        </div>
        <Link href="/invoices/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> New Invoice
          </Button>
        </Link>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input placeholder="Search by invoice no, customer..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Invoice No.</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Customer</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Container</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Port</th>
              <th className="px-3 py-3 text-right text-xs font-medium text-slate-500">FOB</th>
              <th className="px-3 py-3 text-right text-xs font-medium text-slate-500">CIF</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Date</th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="px-5 py-12 text-center text-slate-400">Loading...</td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan={8} className="px-5 py-12 text-center text-slate-400">No invoices found</td></tr>
            ) : (
              invoices.map((inv: Record<string, unknown>) => (
                <tr key={inv.id as string} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link href={`/invoices/${inv.id}`} className="font-mono text-xs font-semibold text-blue-700 hover:underline">
                      {inv.invoiceNo as string}
                    </Link>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-[10px] text-white bg-slate-500 px-1 rounded">FINAL</span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-slate-800">{(inv.customer as Record<string, string>)?.companyName}</p>
                    <p className="text-xs text-slate-400">{(inv.customer as Record<string, string>)?.country}</p>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-500">
                    {(inv.dispatch as Record<string, string>)?.containerNo || "—"}
                  </td>
                  <td className="px-3 py-3 text-slate-600 text-xs">{(inv.portOfDischarge as string) || "—"}</td>
                  <td className="px-3 py-3 text-right font-medium text-slate-700">
                    {inv.totalFOB ? formatCurrency(inv.totalFOB as number, inv.currency as string) : "—"}
                  </td>
                  <td className="px-3 py-3 text-right font-bold text-slate-900">
                    {inv.totalCIF ? formatCurrency(inv.totalCIF as number, inv.currency as string) : "—"}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400">{formatDate(inv.invoiceDate as string)}</td>
                  <td className="px-3 py-3">
                    <a href={`/api/pdf/invoice/${inv.id}`} target="_blank" rel="noreferrer">
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <FileDown className="w-3.5 h-3.5 text-slate-400" />
                      </Button>
                    </a>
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
