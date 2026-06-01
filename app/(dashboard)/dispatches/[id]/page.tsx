"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, FileDown, Receipt } from "lucide-react";
import Link from "next/link";

export default function DispatchDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: dispatch, isLoading } = useQuery({
    queryKey: ["dispatch", id],
    queryFn: () => fetch(`/api/dispatches/${id}`).then((r) => r.json()),
  });

  if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
  if (!dispatch || dispatch.error) return <div className="p-8 text-slate-400">Dispatch not found.</div>;

  const customer = dispatch.quotation?.customer;
  const totalSqm = dispatch.items?.reduce((s: number, i: Record<string, number>) => s + (i.sqm ?? 0), 0);
  const totalNetWt = dispatch.items?.reduce((s: number, i: Record<string, number>) => s + (i.netWeight ?? 0), 0);
  const totalGrossWt = dispatch.items?.reduce((s: number, i: Record<string, number>) => s + (i.grossWeight ?? 0), 0);

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dispatches">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-semibold font-mono text-slate-900">{dispatch.dispatchNo}</h1>
            <p className="text-sm text-slate-500">
              {customer?.companyName} — {formatDate(dispatch.dispatchDate)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {!dispatch.commercialInvoice && (
            <Link href={`/invoices/new?dispatchId=${id}&quotationId=${dispatch.quotation?.id}`}>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Receipt className="w-4 h-4" /> Generate Invoice
              </Button>
            </Link>
          )}
          {dispatch.commercialInvoice && (
            <Link href={`/invoices/${dispatch.commercialInvoice.id}`}>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Receipt className="w-4 h-4" /> View Invoice
              </Button>
            </Link>
          )}
          <a href={`/api/pdf/dispatch/${id}`} target="_blank" rel="noreferrer">
            <Button size="sm" className="gap-1.5">
              <FileDown className="w-4 h-4" /> Download PDF
            </Button>
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Shipment Details</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            {[
              ["Dispatch No.", dispatch.dispatchNo],
              ["Date", formatDate(dispatch.dispatchDate)],
              ["PI Reference", dispatch.quotation?.quotationNo],
              ["Container No.", dispatch.containerNo || "—"],
              ["Seal No.", dispatch.sealNo || "—"],
              ["No. of Packages", dispatch.packageCount ?? "—"],
              ["Gross Weight", dispatch.grossWeight ? `${dispatch.grossWeight.toFixed(2)} kg` : "—"],
              ["Net Weight", dispatch.netWeight ? `${dispatch.netWeight.toFixed(2)} kg` : "—"],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between">
                <span className="text-slate-500">{k}</span>
                <span className="font-medium">{v ?? "—"}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Consignee</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1.5">
            <p className="font-semibold">{customer?.companyName}</p>
            {customer?.contactPerson && <p className="text-slate-500">{customer.contactPerson}</p>}
            {customer?.address && <p className="text-slate-500 whitespace-pre-line">{customer.address}</p>}
            <p className="text-slate-500">{customer?.country}</p>
          </CardContent>
        </Card>
      </div>

      {/* Items */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="px-5 py-3 border-b bg-slate-50">
          <h2 className="text-sm font-semibold text-slate-800">Dispatched Items</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-50">
              <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">#</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Product</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Qty</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Unit</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Sq.M</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Net Wt (kg)</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Gross Wt (kg)</th>
            </tr>
          </thead>
          <tbody>
            {(dispatch.items ?? []).map((item: Record<string, unknown>, i: number) => {
              const product = item.product as Record<string, string>;
              return (
                <tr key={item.id as string} className="border-b last:border-0">
                  <td className="px-5 py-3 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{product?.productCode}</p>
                    <p className="text-xs text-slate-400">{product?.productName}</p>
                  </td>
                  <td className="px-3 py-3 text-right">{item.quantity as number}</td>
                  <td className="px-3 py-3">{item.unit as string}</td>
                  <td className="px-3 py-3 text-right">{item.sqm ? (item.sqm as number).toFixed(3) : "—"}</td>
                  <td className="px-3 py-3 text-right">{item.netWeight ? (item.netWeight as number).toFixed(2) : "—"}</td>
                  <td className="px-3 py-3 text-right">{item.grossWeight ? (item.grossWeight as number).toFixed(2) : "—"}</td>
                </tr>
              );
            })}
            <tr className="bg-slate-50 font-semibold text-sm">
              <td colSpan={4} className="px-5 py-3 text-right text-slate-600">Totals</td>
              <td className="px-3 py-3 text-right">{totalSqm > 0 ? totalSqm.toFixed(3) : "—"}</td>
              <td className="px-3 py-3 text-right">{totalNetWt > 0 ? totalNetWt.toFixed(2) : "—"}</td>
              <td className="px-3 py-3 text-right">{totalGrossWt > 0 ? totalGrossWt.toFixed(2) : "—"}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {dispatch.notes && (
        <div className="bg-white rounded-xl border p-5">
          <p className="text-xs font-semibold text-slate-500 mb-1">Notes</p>
          <p className="text-sm text-slate-700 whitespace-pre-line">{dispatch.notes}</p>
        </div>
      )}
    </div>
  );
}
