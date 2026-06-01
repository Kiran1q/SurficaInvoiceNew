"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { formatDate, formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowLeft, FileDown, GitBranch, Truck, Lock, CheckCircle, Package, ClipboardCheck, Briefcase,
} from "lucide-react";
import Link from "next/link";

export default function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [poDialogOpen, setPoDialogOpen] = useState(false);
  const [poNumber, setPoNumber] = useState("");
  const [poDate, setPoDate] = useState(new Date().toISOString().split("T")[0]);

  const { data: q, isLoading } = useQuery({
    queryKey: ["quotation", id],
    queryFn: () => fetch(`/api/quotations/${id}`).then((r) => r.json()),
  });

  const reviseMutation = useMutation({
    mutationFn: () =>
      fetch(`/api/quotations/${id}/revise`, { method: "POST", headers: { "Content-Type": "application/json" } }).then((r) => r.json()),
    onSuccess: (data) => {
      toast({ title: `Revised: ${data.quotationNo} v${data.version}` });
      qc.invalidateQueries({ queryKey: ["quotation", id] });
    },
  });

  const poMutation = useMutation({
    mutationFn: (data: { poNumber: string; date: string }) =>
      fetch(`/api/quotations/${id}/purchase-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => r.json()),
    onSuccess: () => {
      toast({ title: "Purchase Order recorded" });
      qc.invalidateQueries({ queryKey: ["quotation", id] });
      setPoDialogOpen(false);
      setPoNumber("");
    },
  });

  const lockMutation = useMutation({
    mutationFn: () =>
      fetch(`/api/quotations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isImmutable: true, status: "SENT" }),
      }),
    onSuccess: () => {
      toast({ title: "Document locked and marked as Sent" });
      qc.invalidateQueries({ queryKey: ["quotation", id] });
    },
  });

  if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
  if (!q || q.error) return <div className="p-8 text-slate-400">Not found.</div>;

  const fob = q.items?.reduce((s: number, i: Record<string, number>) => s + i.quantity * i.pricePerUnit, 0) ?? 0;
  const cif = fob + (q.freightAmount ?? 0) + (q.insuranceAmount ?? 0);

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/quotations">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900 font-mono">{q.quotationNo}</h1>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${q.type === "PI" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                {q.type}
              </span>
              <span className="text-xs text-slate-400">v{q.version}</span>
              {q.isImmutable && <Badge variant="warning"><Lock className="w-3 h-3 mr-1" />Locked</Badge>}
              <StatusBadge status={q.status} />
            </div>
            <p className="text-sm text-slate-500">{q.customer?.companyName} — {formatDate(q.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href={`/api/pdf/proforma/${id}`} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm" className="gap-1.5">
              <FileDown className="w-4 h-4" /> PDF
            </Button>
          </a>
          {!q.isImmutable && (
            <Button variant="outline" size="sm" onClick={() => lockMutation.mutate()} className="gap-1.5">
              <Lock className="w-4 h-4" /> Lock & Send
            </Button>
          )}
          {q.isImmutable && (
            <Button variant="outline" size="sm" onClick={() => reviseMutation.mutate()} className="gap-1.5">
              <GitBranch className="w-4 h-4" /> Revise
            </Button>
          )}
          {!q.purchaseOrder && q.type === "PI" && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setPoDialogOpen(true)}>
              <ClipboardCheck className="w-4 h-4" /> Record PO
            </Button>
          )}
          {!q.workOrder && q.type === "PI" && (
            <Link href={`/work-orders?newFor=${id}`}>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Briefcase className="w-4 h-4" /> Work Order
              </Button>
            </Link>
          )}
          <Link href={`/dispatches/new?quotationId=${id}`}>
            <Button size="sm" className="gap-1.5">
              <Truck className="w-4 h-4" /> New Dispatch
            </Button>
          </Link>
        </div>
      </div>

      {/* Status guide */}
      {!q.isImmutable && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-800">
          <span className="font-semibold">Next step: </span>
          Review items and pricing, then click <strong>Lock &amp; Send</strong> to share with the customer and lock the document.
          Once locked, use <strong>Revise</strong> if changes are needed — this creates a new editable version while preserving this one.
        </div>
      )}
      {q.isImmutable && ["REVISED", "CANCELLED"].includes(q.status) && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>This PI is <strong>{q.status.toLowerCase()}</strong> and archived. No further actions available on this version.</span>
        </div>
      )}
      {q.isImmutable && q.status === "SENT" && !q.purchaseOrder && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span><span className="font-semibold">Sent &amp; locked.</span> Awaiting customer confirmation. Once they send a PO, click <strong>Record PO</strong> then raise a <strong>Work Order</strong>.</span>
        </div>
      )}
      {q.purchaseOrder && !q.workOrder && (
        <div className="bg-violet-50 border border-violet-100 rounded-xl px-4 py-3 text-xs text-violet-800">
          <span className="font-semibold">PO received: </span>
          Create a <strong>Work Order</strong> to kick off production.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Summary */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Customer</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1.5">
            <p className="font-semibold text-slate-900">{q.customer?.companyName}</p>
            <p className="text-slate-500">{q.customer?.country}</p>
            {q.customer?.email && <p className="text-blue-600 text-xs">{q.customer.email}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Shipment Terms</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            {[
              ["Incoterms", q.incoterms],
              ["Payment", q.paymentTerms],
              ["Port of Loading", q.portOfLoading],
              ["Port of Discharge", q.portOfDischarge],
              ["Validity", q.validityDate ? formatDate(q.validityDate) : null],
            ].map(([label, value]) => (
              <div key={label as string} className="flex justify-between">
                <span className="text-slate-500">{label}</span>
                <span className="font-medium text-slate-800 text-right">{value || "—"}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Value Summary</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">FOB</span>
              <span className="font-semibold">{formatCurrency(fob, q.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Freight</span>
              <span>{formatCurrency(q.freightAmount ?? 0, q.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Insurance</span>
              <span>{formatCurrency(q.insuranceAmount ?? 0, q.currency)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-semibold">CIF Total</span>
              <span className="font-bold text-blue-700">{formatCurrency(cif, q.currency)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">Products ({q.items?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="dispatches">Dispatches ({q.dispatches?.length ?? 0})</TabsTrigger>
          {q.workOrder && <TabsTrigger value="workorder">Work Order</TabsTrigger>}
          {q.purchaseOrder && <TabsTrigger value="po">Purchase Order</TabsTrigger>}
        </TabsList>

        <TabsContent value="items">
          <div className="bg-white rounded-xl border mt-2 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">#</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Code</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Product</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Qty</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Sq.M</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Net Wt</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Price</th>
                  <th className="px-5 py-2.5 text-right text-xs font-medium text-slate-500">Amount</th>
                </tr>
              </thead>
              <tbody>
                {q.items?.map((item: Record<string, unknown>, i: number) => (
                  <tr key={item.id as string} className="border-b last:border-0">
                    <td className="px-5 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-3 py-3 font-mono text-xs font-semibold text-slate-700">
                      {(item.product as Record<string, string>)?.productCode}
                    </td>
                    <td className="px-3 py-3 text-slate-800">
                      {(item.product as Record<string, string>)?.productName}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">
                      {(item.quantity as number).toFixed(0)} {item.unit as string}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-500">
                      {item.totalSqm ? (item.totalSqm as number).toFixed(2) : "—"}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-500">
                      {item.netWeight ? `${(item.netWeight as number).toFixed(2)} kg` : "—"}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">
                      {formatCurrency(item.pricePerUnit as number, q.currency)}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency((item.quantity as number) * (item.pricePerUnit as number), q.currency)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 border-t">
                  <td colSpan={7} className="px-5 py-2.5 text-right text-sm font-semibold text-slate-700">FOB Total</td>
                  <td className="px-5 py-2.5 text-right font-bold text-slate-900">{formatCurrency(fob, q.currency)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="dispatches">
          <div className="bg-white rounded-xl border mt-2">
            {q.dispatches?.length === 0 ? (
              <div className="p-10 text-center text-slate-400">
                <Truck className="w-8 h-8 mx-auto mb-2 opacity-40" />
                No dispatches yet
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">Dispatch No.</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Date</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Container</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Packages</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {q.dispatches?.map((d: Record<string, unknown>) => (
                    <tr key={d.id as string} className="border-b last:border-0">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-700">
                        {d.dispatchNo as string}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{formatDate(d.dispatchDate as string)}</td>
                      <td className="px-3 py-3 font-mono text-xs">{(d.containerNo as string) || "—"}</td>
                      <td className="px-3 py-3">{(d.packageCount as number) || "—"}</td>
                      <td className="px-3 py-3">
                        {(d.commercialInvoice as Record<string, string>) ? (
                          <Link href={`/invoices/${(d.commercialInvoice as Record<string, string>).id}`}
                            className="font-mono text-xs text-blue-700 hover:underline">
                            {(d.commercialInvoice as Record<string, string>).invoiceNo}
                          </Link>
                        ) : (
                          <Link href={`/invoices/new?dispatchId=${d.id}&quotationId=${id}`}
                            className="text-xs text-green-700 hover:underline">
                            Generate Invoice →
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </TabsContent>

        {q.workOrder && (
          <TabsContent value="workorder">
            <Card className="mt-2">
              <CardContent className="pt-4 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Work Order No.</span>
                  <span className="font-mono font-semibold">{q.workOrder.workOrderNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <StatusBadge status={q.workOrder.status} />
                </div>
                {q.workOrder.deadline && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Deadline</span>
                    <span>{formatDate(q.workOrder.deadline)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {q.purchaseOrder && (
          <TabsContent value="po">
            <Card className="mt-2">
              <CardContent className="pt-4 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">PO Number</span>
                  <span className="font-semibold">{q.purchaseOrder.poNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PO Date</span>
                  <span>{formatDate(q.purchaseOrder.date)}</span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {q.notes && (
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
          <p className="text-xs font-semibold text-amber-700 mb-1">Notes</p>
          <p className="text-sm text-amber-900">{q.notes}</p>
        </div>
      )}

      <Dialog open={poDialogOpen} onOpenChange={setPoDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Record Customer Purchase Order</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>PO Number *</Label>
              <Input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} className="mt-1" placeholder="e.g. PO-2024-0012" />
            </div>
            <div>
              <Label>PO Date</Label>
              <Input type="date" value={poDate} onChange={(e) => setPoDate(e.target.value)} className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPoDialogOpen(false)}>Cancel</Button>
            <Button
              disabled={!poNumber || poMutation.isPending}
              onClick={() => poMutation.mutate({ poNumber, date: poDate })}
            >
              {poMutation.isPending ? "Saving..." : "Save PO"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
