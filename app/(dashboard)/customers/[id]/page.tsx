"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { formatDate, formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Globe, Mail, Phone, MapPin, Plus, Trash2, History, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import Link from "next/link";

// Format date in IST timezone
function formatIST(dateStr: string) {
  return new Date(dateStr).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }) + " IST";
}

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [newProductId, setNewProductId] = useState<string | undefined>(undefined);
  const [newPrice, setNewPrice] = useState("");
  const [selectResetKey, setSelectResetKey] = useState(0);
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState("");

  const { data: customer, isLoading } = useQuery({
    queryKey: ["customer", id],
    queryFn: () => fetch(`/api/customers/${id}`).then((r) => r.json()),
  });

  const { data: pricing = [] } = useQuery({
    queryKey: ["customer-pricing", id],
    queryFn: () => fetch(`/api/customers/${id}/pricing`).then((r) => r.json()),
    enabled: !!id,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products?active=true").then((r) => r.json()),
  });

  const addPricing = useMutation({
    mutationFn: (body: { productId: string; price: number; currency: string }) =>
      fetch(`/api/customers/${id}/pricing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-pricing", id] });
      setNewProductId(undefined);
      setNewPrice("");
      setSelectResetKey((k) => k + 1);
      toast({ title: "Rate added" });
    },
  });

  const removePricing = useMutation({
    mutationFn: (productId: string) =>
      fetch(`/api/customers/${id}/pricing`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-pricing", id] });
      toast({ title: "Rate removed" });
    },
  });

  const updatePricing = useMutation({
    mutationFn: (body: { productId: string; price: number; currency: string }) =>
      fetch(`/api/customers/${id}/pricing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-pricing", id] });
      setEditingPriceId(null);
      setEditingPriceValue("");
      toast({ title: "Rate updated" });
    },
    onError: () => toast({ title: "Error updating rate", variant: "destructive" }),
  });

  const currency = customer?.currency || "USD";
  const pricedProductIds = new Set((pricing as Array<Record<string, string>>).map((p) => p.productId));
  const availableProducts = (products as Array<Record<string, string>>).filter((p) => !pricedProductIds.has(p.id));

  if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
  if (!customer || customer.error) return <div className="p-8 text-slate-400">Customer not found.</div>;

  // Build timeline events from all linked docs
  const timelineEvents: Array<{ date: string; type: string; label: string; href?: string; status?: string; sub?: string }> = [
    { date: customer.createdAt, type: "created", label: "Customer created" },
    ...(customer.enquiries ?? []).map((e: Record<string, unknown>) => ({
      date: e.createdAt as string,
      type: "enquiry",
      label: `Enquiry ${e.enquiryNo}`,
      href: `/enquiries/${e.id}`,
      status: e.status as string,
    })),
    ...(customer.quotations ?? []).map((q: Record<string, unknown>) => ([
      {
        date: q.createdAt as string,
        type: "pi",
        label: `PI ${q.quotationNo}`,
        href: `/quotations/${q.id}`,
        status: q.status as string,
      },
      ...(q.workOrder ? [{
        date: (q.workOrder as Record<string, unknown>).createdAt as string,
        type: "workorder",
        label: `Work Order`,
        sub: `for ${q.quotationNo as string}`,
        status: (q.workOrder as Record<string, unknown>).status as string,
      }] : []),
      ...((q.dispatches as Array<Record<string, unknown>>) ?? []).map((d) => ({
        date: d.dispatchDate as string,
        type: "dispatch",
        label: `Dispatch ${d.dispatchNo}`,
        href: `/dispatches/${d.id}`,
        sub: `for ${q.quotationNo as string}`,
      })),
    ])).flat(),
    ...(customer.commercialInvoices ?? []).map((inv: Record<string, unknown>) => ({
      date: inv.invoiceDate as string,
      type: "invoice",
      label: `Invoice ${inv.invoiceNo}`,
      href: `/invoices/${inv.id}`,
    })),
    // Rate changes
    ...(customer.customerPricing ?? []).flatMap((p: Record<string, unknown>) =>
      ((p.history as Array<Record<string, unknown>>) ?? []).map((h) => ({
        date: h.createdAt as string,
        type: "rate",
        label: `Rate updated — ${(p.product as Record<string, string>)?.productCode}`,
        sub: h.oldPrice != null
          ? `${(h.oldPrice as number).toFixed(2)} → ${(h.newPrice as number).toFixed(2)} ${h.currency}`
          : `New rate: ${(h.newPrice as number).toFixed(2)} ${h.currency}`,
      }))
    ),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const typeColors: Record<string, string> = {
    created: "bg-slate-200 text-slate-700",
    enquiry: "bg-blue-100 text-blue-700",
    pi: "bg-violet-100 text-violet-700",
    invoice: "bg-green-100 text-green-700",
    dispatch: "bg-amber-100 text-amber-700",
    workorder: "bg-orange-100 text-orange-700",
    rate: "bg-teal-100 text-teal-700",
  };

  const typeLabels: Record<string, string> = {
    created: "Customer",
    enquiry: "Enquiry",
    pi: "PI",
    invoice: "Invoice",
    dispatch: "Dispatch",
    workorder: "Work Order",
    rate: "Rate",
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/customers" className="p-1.5 hover:bg-slate-100 rounded-lg">
          <ArrowLeft className="w-4 h-4 text-slate-500" />
        </Link>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{customer.companyName}</h1>
          <p className="text-sm text-slate-500">{customer.country}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Contact Details</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {customer.contactPerson && (
              <div className="flex items-start gap-2">
                <span className="text-slate-400 mt-0.5 font-bold text-xs">P</span>
                <span>{customer.contactPerson}</span>
              </div>
            )}
            {customer.email && (
              <div className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-slate-400 mt-0.5" />
                <span>{customer.email}</span>
              </div>
            )}
            {customer.phone && (
              <div className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-slate-400 mt-0.5" />
                <span>{customer.phone}</span>
              </div>
            )}
            {customer.address && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                <span className="text-slate-600 whitespace-pre-wrap">{customer.address}</span>
              </div>
            )}
            <div className="flex items-start gap-2">
              <Globe className="w-4 h-4 text-slate-400 mt-0.5" />
              <span>{customer.country}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Trade Terms</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Currency</span>
              <Badge variant="muted">{customer.currency}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Incoterm</span>
              <span className="font-medium">{customer.incotermPref || "—"}</span>
            </div>
            <div className="pt-1">
              <span className="text-slate-500 block mb-1">Payment Terms</span>
              <p className="text-slate-700 bg-slate-50 rounded-lg p-2 text-xs">{customer.paymentTerms || "—"}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Activity Summary</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Enquiries</span>
              <span className="font-semibold text-slate-900">{customer.enquiries?.length ?? 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Proforma Invoices</span>
              <span className="font-semibold text-slate-900">{customer.quotations?.length ?? 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Commercial Invoices</span>
              <span className="font-semibold text-slate-900">{customer.commercialInvoices?.length ?? 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="ratesheets">
        <TabsList>
          <TabsTrigger value="ratesheets">Rate Sheet</TabsTrigger>
          <TabsTrigger value="quotations">Proforma Invoices</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="enquiries">Enquiries</TabsTrigger>
          <TabsTrigger value="timeline">Activity Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="ratesheets">
          <div className="bg-white rounded-xl border mt-2">
            <div className="px-5 py-3 border-b flex items-center justify-between">
              <p className="text-sm font-medium text-slate-700">Product Prices for {customer.companyName}</p>
              <span className="text-xs text-slate-400">{(pricing as Array<unknown>).length} products priced</span>
            </div>

            {/* Add new rate row */}
            <div className="px-5 py-3 border-b bg-slate-50 flex items-center gap-3">
              <Select key={selectResetKey} onValueChange={(v) => setNewProductId(v)}>
                <SelectTrigger className="flex-1 h-8 text-xs">
                  <SelectValue placeholder="Select product to add..." />
                </SelectTrigger>
                <SelectContent>
                  {availableProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.productCode} — {p.productName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                step="0.01"
                placeholder={`Price (${currency})`}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-32 h-8 text-xs"
              />
              <Button
                size="sm"
                className="h-8 gap-1"
                disabled={!newProductId || !newPrice || addPricing.isPending}
                onClick={() => newProductId && addPricing.mutate({ productId: newProductId, price: parseFloat(newPrice), currency })}
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </Button>
            </div>

            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">Product Code</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Name</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Finish</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Thickness</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Rate / Sheet ({currency})</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">History</th>
                  <th className="px-3 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody>
                {(pricing as Array<Record<string, unknown>>).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400 text-sm">
                      No rates set yet. Add products above.
                    </td>
                  </tr>
                ) : (
                  (pricing as Array<Record<string, unknown>>).map((p) => {
                    const prod = p.product as Record<string, string>;
                    const hist = (p.history as Array<Record<string, unknown>>) ?? [];
                    const isExpanded = expandedHistory === (p.id as string);
                    return (
                      <>
                        <tr key={p.id as string} className="border-b hover:bg-slate-50">
                          <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">{prod.productCode}</td>
                          <td className="px-3 py-3 font-medium text-slate-800">{prod.productName}</td>
                          <td className="px-3 py-3 text-slate-500 text-xs">{prod.finish || "—"}</td>
                          <td className="px-3 py-3 text-slate-500 text-xs">{prod.thickness || "—"}</td>
                          <td className="px-3 py-3 text-right font-semibold text-slate-800">
                            {editingPriceId === (p.id as string) ? (
                              <div className="flex items-center justify-end gap-1">
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={editingPriceValue}
                                  onChange={(e) => setEditingPriceValue(e.target.value)}
                                  className="h-7 w-24 text-xs text-right"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && editingPriceValue) {
                                      updatePricing.mutate({ productId: p.productId as string, price: parseFloat(editingPriceValue), currency });
                                    }
                                    if (e.key === "Escape") { setEditingPriceId(null); setEditingPriceValue(""); }
                                  }}
                                />
                                <Button size="sm" className="h-7 px-2 text-xs" disabled={!editingPriceValue || updatePricing.isPending}
                                  onClick={() => updatePricing.mutate({ productId: p.productId as string, price: parseFloat(editingPriceValue), currency })}>
                                  Save
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs"
                                  onClick={() => { setEditingPriceId(null); setEditingPriceValue(""); }}>
                                  ✕
                                </Button>
                              </div>
                            ) : (
                              <button
                                className="hover:text-blue-600 hover:underline cursor-pointer tabular-nums"
                                onClick={() => { setEditingPriceId(p.id as string); setEditingPriceValue(String(p.price)); }}
                                title="Click to edit"
                              >
                                {(p.price as number).toFixed(2)}
                              </button>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            {hist.length > 0 && (
                              <button
                                onClick={() => setExpandedHistory(isExpanded ? null : p.id as string)}
                                className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
                              >
                                <History className="w-3 h-3" />
                                {hist.length} change{hist.length !== 1 ? "s" : ""}
                                {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <Button
                              variant="ghost" size="icon" className="h-7 w-7"
                              onClick={() => removePricing.mutate(p.productId as string)}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            </Button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr key={`hist-${p.id}`} className="bg-slate-50 border-b">
                            <td colSpan={7} className="px-5 py-2">
                              <p className="text-xs font-semibold text-slate-500 mb-1.5">Price Change History</p>
                              <div className="space-y-1">
                                {hist.map((h) => (
                                  <div key={h.id as string} className="flex items-center gap-3 text-xs text-slate-600">
                                    <span className="text-slate-400 w-44 shrink-0">{formatIST(h.createdAt as string)}</span>
                                    <span className="text-slate-400">by {h.changedBy as string || "system"}</span>
                                    <span>
                                      {h.oldPrice != null ? (
                                        <><span className="line-through text-slate-400">{(h.oldPrice as number).toFixed(2)}</span> → </>
                                      ) : "New: "}
                                      <span className="font-semibold text-slate-800">{(h.newPrice as number).toFixed(2)} {h.currency as string}</span>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="quotations">
          <div className="bg-white rounded-xl border mt-2">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">Doc No.</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Version</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Status</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Date</th>
                </tr>
              </thead>
              <tbody>
                {(customer.quotations ?? []).length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-400">No proforma invoices</td></tr>
                ) : (
                  (customer.quotations ?? []).map((q: Record<string, unknown>) => (
                    <tr key={q.id as string} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link href={`/quotations/${q.id}`} className="font-mono text-xs font-medium text-blue-700 hover:underline">
                          {q.quotationNo as string}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-slate-600">v{q.version as number}</td>
                      <td className="px-3 py-3"><StatusBadge status={q.status as string} /></td>
                      <td className="px-3 py-3 text-slate-500 text-xs">{formatDate(q.createdAt as string)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="invoices">
          <div className="bg-white rounded-xl border mt-2">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">Invoice No.</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Date</th>
                  <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">CIF Value</th>
                </tr>
              </thead>
              <tbody>
                {(customer.commercialInvoices ?? []).length === 0 ? (
                  <tr><td colSpan={3} className="px-5 py-8 text-center text-slate-400">No invoices</td></tr>
                ) : (
                  (customer.commercialInvoices ?? []).map((inv: Record<string, unknown>) => (
                    <tr key={inv.id as string} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link href={`/invoices/${inv.id}`} className="font-mono text-xs font-medium text-blue-700 hover:underline">
                          {inv.invoiceNo as string}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-slate-500 text-xs">{formatDate(inv.invoiceDate as string)}</td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-800">
                        {formatCurrency((inv.totalCIF as number) ?? 0, inv.currency as string)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="enquiries">
          <div className="bg-white rounded-xl border mt-2">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">Enquiry No.</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Status</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Date</th>
                </tr>
              </thead>
              <tbody>
                {(customer.enquiries ?? []).length === 0 ? (
                  <tr><td colSpan={3} className="px-5 py-8 text-center text-slate-400">No enquiries</td></tr>
                ) : (
                  (customer.enquiries ?? []).map((e: Record<string, unknown>) => (
                    <tr key={e.id as string} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700">{e.enquiryNo as string}</td>
                      <td className="px-3 py-3"><StatusBadge status={e.status as string} /></td>
                      <td className="px-3 py-3 text-slate-500 text-xs">{formatDate(e.createdAt as string)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <div className="bg-white rounded-xl border mt-2 p-5">
            <p className="text-sm font-semibold text-slate-700 mb-4">Activity Timeline — {customer.companyName}</p>
            {timelineEvents.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No activity yet</p>
            ) : (
              <div className="relative">
                <div className="absolute left-3 top-0 bottom-0 w-px bg-slate-200" />
                <div className="space-y-4 pl-10">
                  {timelineEvents.map((event, i) => (
                    <div key={i} className="relative">
                      <div className="absolute -left-7 top-1 w-2 h-2 rounded-full bg-slate-400" />
                      <div className="flex items-start gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${typeColors[event.type] || "bg-slate-100 text-slate-600"}`}>
                              {typeLabels[event.type] || event.type}
                            </span>
                            {event.href ? (
                              <Link href={event.href} className="text-sm font-medium text-blue-700 hover:underline">{event.label}</Link>
                            ) : (
                              <span className="text-sm font-medium text-slate-800">{event.label}</span>
                            )}
                            {event.status && <StatusBadge status={event.status} />}
                          </div>
                          {event.sub && <p className="text-xs text-slate-500 mt-0.5 ml-0.5">{event.sub}</p>}
                          <p className="text-xs text-slate-400 mt-0.5">{formatIST(event.date)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
