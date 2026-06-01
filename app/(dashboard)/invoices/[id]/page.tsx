"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { formatDate, formatCurrency, numberToWords } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileDown, Lock } from "lucide-react";
import Link from "next/link";

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: invoice, isLoading } = useQuery({
    queryKey: ["invoice", id],
    queryFn: () => fetch(`/api/invoices/${id}`).then((r) => r.json()),
  });

  if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
  if (!invoice || invoice.error) return <div className="p-8 text-slate-400">Not found.</div>;

  const cif = invoice.totalCIF ?? 0;
  const totalSqm = invoice.items?.reduce((s: number, i: Record<string, number>) => s + (i.sqm ?? 0), 0);
  const totalNetWt = invoice.items?.reduce((s: number, i: Record<string, number>) => s + (i.netWeight ?? 0), 0);

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/invoices">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold font-mono text-slate-900">{invoice.invoiceNo}</h1>
              <Badge variant="warning"><Lock className="w-3 h-3 mr-1" />Immutable</Badge>
            </div>
            <p className="text-sm text-slate-500">{invoice.customer?.companyName} — {formatDate(invoice.invoiceDate)}</p>
          </div>
        </div>
        <a href={`/api/pdf/invoice/${id}`} target="_blank" rel="noreferrer">
          <Button size="sm" className="gap-1.5">
            <FileDown className="w-4 h-4" /> Download PDF
          </Button>
        </a>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Consignee</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1">
            <p className="font-semibold">{invoice.consignee || invoice.customer?.companyName}</p>
            <p className="text-slate-500">{invoice.customer?.country}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Shipment</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1.5">
            {[
              ["Port of Loading", invoice.portOfLoading],
              ["Port of Discharge", invoice.portOfDischarge],
              ["Country of Origin", invoice.countryOfOrigin],
              ["Payment Terms", invoice.paymentTerms],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between">
                <span className="text-slate-500">{k}</span>
                <span className="font-medium">{v || "—"}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">CIF Summary</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">FOB</span>
              <span className="font-semibold">{formatCurrency(invoice.totalFOB ?? 0, invoice.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Freight</span>
              <span>{formatCurrency(invoice.freightAmount, invoice.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Insurance</span>
              <span>{formatCurrency(invoice.insuranceAmount, invoice.currency)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-bold">CIF Total</span>
              <span className="font-bold text-blue-700">{formatCurrency(cif, invoice.currency)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Items table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">#</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">HS Code</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Product</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Qty</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Sq.M</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Net Wt (kg)</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Rate/{invoice.currency}/sqm</th>
              <th className="px-5 py-2.5 text-right text-xs font-medium text-slate-500">Value ({invoice.currency})</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map((item: Record<string, unknown>, i: number) => (
              <tr key={item.id as string} className="border-b last:border-0">
                <td className="px-5 py-3 text-slate-400">{i + 1}</td>
                <td className="px-3 py-3 font-mono text-xs text-slate-500">
                  {(item.product as Record<string, string>)?.hsCode || "—"}
                </td>
                <td className="px-3 py-3">
                  <p className="font-semibold text-slate-800">
                    {(item.product as Record<string, string>)?.productCode}
                  </p>
                  <p className="text-xs text-slate-500">{(item.product as Record<string, string>)?.productName}</p>
                </td>
                <td className="px-3 py-3 text-right text-slate-700">
                  {(item.quantity as number).toFixed(0)} {item.unit as string}
                </td>
                <td className="px-3 py-3 text-right text-slate-700">
                  {item.sqm ? (item.sqm as number).toFixed(2) : "—"}
                </td>
                <td className="px-3 py-3 text-right text-slate-700">
                  {item.netWeight ? (item.netWeight as number).toFixed(2) : "—"}
                </td>
                <td className="px-3 py-3 text-right text-slate-700">
                  {item.pricePerSqm ? (item.pricePerSqm as number).toFixed(2) : "—"}
                </td>
                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                  {item.totalValue ? formatCurrency(item.totalValue as number, invoice.currency) : "—"}
                </td>
              </tr>
            ))}
            <tr className="bg-slate-50 border-t text-sm font-semibold">
              <td colSpan={4} className="px-5 py-2.5 text-right text-slate-600">Totals</td>
              <td className="px-3 py-2.5 text-right">{totalSqm?.toFixed(2) ?? "—"}</td>
              <td className="px-3 py-2.5 text-right">{totalNetWt?.toFixed(2) ?? "—"}</td>
              <td />
              <td className="px-5 py-2.5 text-right font-bold text-slate-900">
                {formatCurrency(invoice.totalFOB ?? 0, invoice.currency)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Amount in words */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <p className="text-xs font-semibold text-blue-700 mb-1">Amount in Words (CIF)</p>
        <p className="text-sm text-blue-900 font-medium">
          {invoice.currency} {numberToWords(cif)}
        </p>
      </div>

      {/* CIF Bifurcation */}
      <div className="bg-slate-50 border rounded-xl p-4 text-sm">
        <p className="font-semibold text-slate-700 mb-2">CIF Bifurcation</p>
        <p className="text-slate-600">
          FOB: {formatCurrency(invoice.totalFOB ?? 0, invoice.currency)} &nbsp;|&nbsp;
          Freight: {formatCurrency(invoice.freightAmount, invoice.currency)} &nbsp;|&nbsp;
          Insurance: {formatCurrency(invoice.insuranceAmount, invoice.currency)}
        </p>
      </div>

      {/* Advance license */}
      {invoice.advLicenseRefs && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
          <p className="text-xs font-semibold text-amber-700 mb-1">Advance License Reference</p>
          <p className="text-sm text-amber-900">{invoice.advLicenseRefs}</p>
        </div>
      )}

      {/* Declaration */}
      {invoice.declarations && (
        <div className="bg-slate-50 border rounded-xl p-4 text-sm">
          <p className="font-semibold text-slate-700 mb-1">Declaration</p>
          <p className="text-slate-600">{invoice.declarations}</p>
        </div>
      )}

      {/* Container / dispatch */}
      {invoice.dispatch && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Dispatch Reference</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-slate-500 text-xs">Dispatch Note</p>
              <p className="font-mono font-semibold">{invoice.dispatch.dispatchNo}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Container</p>
              <p className="font-mono">{invoice.dispatch.containerNo || "—"}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Seal No.</p>
              <p className="font-mono">{invoice.dispatch.sealNo || "—"}</p>
            </div>
            <div>
              <p className="text-slate-500 text-xs">Packages</p>
              <p>{invoice.dispatch.packageCount || "—"}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
