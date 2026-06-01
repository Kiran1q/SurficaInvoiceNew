"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, FileDown, ExternalLink, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default function QuotationsPage() {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ["quotations", search, filterType, filterStatus],
    queryFn: () =>
      fetch(`/api/quotations?search=${encodeURIComponent(search)}&type=${filterType === "all" ? "" : filterType}&status=${filterStatus === "all" ? "" : filterStatus}`)
        .then((r) => r.json()),
  });

  const totalValue = (items: Array<Record<string, number>>) =>
    items?.reduce((s, i) => s + i.quantity * i.pricePerUnit, 0) ?? 0;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Quotations & Proforma Invoices</h1>
          <p className="text-sm text-slate-500">{quotations.length} documents</p>
        </div>
        <Link href="/quotations/new">
          <Button size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> New Quotation / PI
          </Button>
        </Link>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search by doc no, customer..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="QUOTATION">Quotation</SelectItem>
            <SelectItem value="PI">Proforma Invoice</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {["DRAFT", "SENT", "APPROVED", "REVISED", "CANCELLED"].map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Doc No.</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Customer</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Type</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Ver.</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Incoterm</th>
              <th className="px-3 py-3 text-right text-xs font-medium text-slate-500">FOB Value</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Status</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Dispatches</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Date</th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={10} className="px-5 py-12 text-center text-slate-400">Loading...</td></tr>
            ) : quotations.length === 0 ? (
              <tr><td colSpan={10} className="px-5 py-12 text-center text-slate-400">No documents found</td></tr>
            ) : (
              quotations.map((q: Record<string, unknown>) => {
                const fob = totalValue(q.items as Array<Record<string, number>>);
                return (
                  <tr key={q.id as string} className="border-b last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link href={`/quotations/${q.id as string}`} className="font-mono text-xs font-semibold text-blue-700 hover:underline">{q.quotationNo as string}</Link>
                      {!!(q.isImmutable) && <Lock className="inline w-3 h-3 ml-1 text-slate-400" aria-label="Document locked" />}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-800">
                        {(q.customer as Record<string, string>)?.companyName}
                      </p>
                      <p className="text-xs text-slate-400">{(q.customer as Record<string, string>)?.country}</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${q.type === "PI" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                        {q.type as string}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600">v{q.version as number}</td>
                    <td className="px-3 py-3 text-slate-600">{(q.incoterms as string) || "—"}</td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-800">
                      {fob > 0 ? formatCurrency(fob, (q.customer as Record<string, string>)?.currency || "USD") : "—"}
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={q.status as string} /></td>
                    <td className="px-3 py-3">
                      <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">
                        {(q._count as Record<string, number>)?.dispatches ?? 0}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-400">{formatDate(q.createdAt as string)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <Link href={`/quotations/${q.id}`}>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                          </Button>
                        </Link>
                        <a
                          href={`/api/pdf/proforma/${q.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 hover:bg-slate-100 rounded-lg"
                        >
                          <FileDown className="w-3.5 h-3.5 text-slate-400" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
