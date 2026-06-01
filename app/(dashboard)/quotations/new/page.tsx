"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, ArrowLeft, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

const schema = z.object({
  type: z.enum(["QUOTATION", "PI"]),
  customerId: z.string().min(1, "Required"),
  enquiryId: z.string().optional(),
  validityDate: z.string().optional(),
  paymentTerms: z.string().optional(),
  incoterms: z.string().optional(),
  portOfLoading: z.string().optional(),
  portOfDischarge: z.string().optional(),
  currency: z.string().default("USD"),
  freightAmount: z.string().default("0"),
  insuranceAmount: z.string().default("0"),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1, "Required"),
    quantity: z.string().min(1),
    unit: z.string(),
    pricePerUnit: z.string().min(1),
  })).min(1),
});

type FormData = z.infer<typeof schema>;

const INCOTERMS = ["EXW", "FOB", "CIF", "CFR", "CPT", "CIP", "DAP", "DDP"];
const CURRENCIES = ["USD", "EUR", "GBP", "AED", "INR"];

export default function NewQuotationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const preCustomerId = searchParams.get("customerId") ?? "";
  const preEnquiryId = searchParams.get("enquiryId") ?? "";

  const [selectedCustomerId, setSelectedCustomerId] = useState(preCustomerId);
  const [selectedEnquiryId, setSelectedEnquiryId] = useState(preEnquiryId);
  const [enquiryLoaded, setEnquiryLoaded] = useState(false);

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: () => fetch("/api/customers?active=true").then((r) => r.json()),
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products?active=true").then((r) => r.json()),
  });

  // Enquiries for the selected customer — used in the optional enquiry linker
  const { data: customerEnquiries = [] } = useQuery({
    queryKey: ["customer-enquiries", selectedCustomerId],
    queryFn: () => fetch(`/api/enquiries?customerId=${selectedCustomerId}`).then((r) => r.json()),
    enabled: !!selectedCustomerId,
  });

  // Full detail for the linked enquiry (needed to pull items)
  const { data: linkedEnquiry } = useQuery({
    queryKey: ["enquiry", selectedEnquiryId],
    queryFn: () => fetch(`/api/enquiries/${selectedEnquiryId}`).then((r) => r.json()),
    enabled: !!selectedEnquiryId,
  });

  const { data: customerPricing = [] } = useQuery({
    queryKey: ["customer-pricing", selectedCustomerId],
    queryFn: () => fetch(`/api/customers/${selectedCustomerId}/pricing`).then((r) => r.json()),
    enabled: !!selectedCustomerId,
  });

  const pricingMap = Object.fromEntries(
    (customerPricing as Array<Record<string, unknown>>).map((p) => [p.productId as string, p.price as number])
  );

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: "PI",
      customerId: preCustomerId,
      enquiryId: preEnquiryId || undefined,
      currency: "USD",
      freightAmount: "0",
      insuranceAmount: "0",
      items: [{ productId: "", quantity: "", unit: "SHEETS", pricePerUnit: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = watch("items");
  const watchedFreight = watch("freightAmount");
  const watchedInsurance = watch("insuranceAmount");

  const productMap = Object.fromEntries((products as Array<Record<string, unknown>>).map((p) => [p.id as string, p]));

  // Auto-fill trade terms from customer profile when customer is selected
  const customerFilledRef = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedCustomerId || customerFilledRef.current === selectedCustomerId) return;
    const customer = (customers as Array<Record<string, unknown>>).find((c) => (c.id as string) === selectedCustomerId);
    if (!customer) return;
    customerFilledRef.current = selectedCustomerId;
    if (customer.currency) setValue("currency", customer.currency as string);
    if (customer.incotermPref) setValue("incoterms", customer.incotermPref as string);
    if (customer.paymentTerms) setValue("paymentTerms", customer.paymentTerms as string);
    if (customer.portOfLoading) setValue("portOfLoading", customer.portOfLoading as string);
    if (customer.portOfDischarge) setValue("portOfDischarge", customer.portOfDischarge as string);
  }, [selectedCustomerId, customers, setValue]);

  // Helper to load items from an enquiry into the form
  const loadItemsFromEnquiry = (enq: Record<string, unknown>) => {
    const filledItems = (enq.items as Array<Record<string, unknown>>).map((item) => {
      const productId = (item.product as Record<string, string>)?.id || item.productId as string || "";
      const price = pricingMap[productId];
      return {
        productId,
        quantity: String(item.quantity),
        unit: item.unit as string || "SHEETS",
        pricePerUnit: price != null ? String(price) : "",
      };
    });
    setValue("items", filledItems as FormData["items"]);
    setEnquiryLoaded(true);
  };

  // When arriving via ?enquiryId= URL param, auto-load items once enquiry + pricing both ready
  const autoLoadedRef = useRef(false);
  useEffect(() => {
    if (preEnquiryId && linkedEnquiry && !linkedEnquiry.error && linkedEnquiry.items?.length && !autoLoadedRef.current) {
      autoLoadedRef.current = true;
      loadItemsFromEnquiry(linkedEnquiry as Record<string, unknown>);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedEnquiry, pricingMap]);

  // Auto-fill SQM when product + qty changes
  const getAutoCalcs = (productId: string, qty: number) => {
    const p = productMap[productId];
    if (!p || !qty) return { sqm: 0, weight: 0 };
    const sqm = ((p.sqmPerSheet as number) ?? 0) * qty;
    const weight = ((p.weightPerSheet as number) ?? 0) * qty;
    return { sqm, weight };
  };

  const fob = watchedItems?.reduce((sum, item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.pricePerUnit) || 0;
    return sum + qty * price;
  }, 0) ?? 0;
  const freight = parseFloat(watchedFreight) || 0;
  const insurance = parseFloat(watchedInsurance) || 0;
  const cif = fob + freight + insurance;
  const currency = watch("currency") ?? "USD";

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = {
        ...data,
        freightAmount: parseFloat(data.freightAmount),
        insuranceAmount: parseFloat(data.insuranceAmount),
        enquiryId: data.enquiryId || null,
        items: data.items.map((item) => {
          const qty = parseFloat(item.quantity);
          const { sqm, weight } = getAutoCalcs(item.productId, qty);
          const p = productMap[item.productId];
          return {
            productId: item.productId,
            quantity: qty,
            unit: item.unit,
            pricePerUnit: parseFloat(item.pricePerUnit),
            sqmPerSheet: (p?.sqmPerSheet as number) ?? null,
            totalSqm: sqm || null,
            netWeight: weight || null,
          };
        }),
      };
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: `Proforma Invoice created: ${data.quotationNo}` });
      router.push(`/quotations/${data.id}`);
    },
    onError: () => toast({ title: "Error", variant: "destructive" }),
  });

  return (
    <div className="p-6 max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/quotations">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-xl font-semibold text-slate-900">New Proforma Invoice</h1>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
        {/* Document type + customer */}
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-slate-800 text-sm">Document Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Customer *</Label>
              {/* key forces re-mount after customers load so defaultValue is respected */}
              <Select
                key={`customer-${(customers as Array<unknown>).length}-${preCustomerId}`}
                defaultValue={preCustomerId}
                onValueChange={(v) => { setValue("customerId", v); setSelectedCustomerId(v); }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select customer..." />
                </SelectTrigger>
                <SelectContent>
                  {(customers as Array<Record<string, string>>).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.companyName} — {c.country}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.customerId && <p className="text-red-500 text-xs mt-1">{errors.customerId.message}</p>}
            </div>
            <div>
              <Label>Validity Date</Label>
              <Input {...register("validityDate")} type="date" className="mt-1" />
            </div>
          </div>

          {/* Enquiry linker — optional reference */}
          {selectedCustomerId && (
            <div className="border rounded-lg p-3 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-600">Link to Enquiry <span className="font-normal text-slate-400">(optional)</span></p>
                {selectedEnquiryId && (
                  <button
                    type="button"
                    className="text-xs text-slate-400 hover:text-slate-600"
                    onClick={() => { setSelectedEnquiryId(""); setValue("enquiryId", undefined); setEnquiryLoaded(false); }}
                  >
                    ✕ Remove link
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Select
                  key={`enq-${selectedCustomerId}-${(customerEnquiries as Array<unknown>).length}`}
                  value={selectedEnquiryId || "__none__"}
                  onValueChange={(v) => {
                    const id = v === "__none__" ? "" : v;
                    setSelectedEnquiryId(id);
                    setValue("enquiryId", id || undefined);
                    setEnquiryLoaded(false);
                  }}
                >
                  <SelectTrigger className="flex-1 h-8 text-xs bg-white">
                    <SelectValue placeholder="Select an enquiry to link..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— No enquiry link —</SelectItem>
                    {(customerEnquiries as Array<Record<string, unknown>>).map((e) => (
                      <SelectItem key={e.id as string} value={e.id as string}>
                        {e.enquiryNo as string} · {(e.items as Array<unknown>)?.length ?? 0} products · {e.status as string}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedEnquiryId && linkedEnquiry && !linkedEnquiry.error && !enquiryLoaded && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs shrink-0"
                    onClick={() => loadItemsFromEnquiry(linkedEnquiry as Record<string, unknown>)}
                  >
                    ↓ Load items
                  </Button>
                )}
                {enquiryLoaded && (
                  <span className="text-xs text-green-600 shrink-0">✓ Items loaded</span>
                )}
              </div>
              {selectedEnquiryId && (
                <p className="text-[11px] text-slate-400">This PI will be linked to the enquiry for traceability. Items can be freely edited.</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Currency</Label>
              <Select value={watch("currency") || "USD"} onValueChange={(v) => setValue("currency", v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Incoterms</Label>
              <Select value={watch("incoterms") || ""} onValueChange={(v) => setValue("incoterms", v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {INCOTERMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Payment Terms</Label>
              <Input {...register("paymentTerms")} className="mt-1" placeholder="e.g. 30% Advance, 70% BL" />
            </div>
            <div>
              <Label>Port of Loading</Label>
              <Input {...register("portOfLoading")} className="mt-1" placeholder="e.g. Nhava Sheva" />
            </div>
            <div>
              <Label>Port of Discharge</Label>
              <Input {...register("portOfDischarge")} className="mt-1" placeholder="e.g. Jebel Ali" />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="bg-white rounded-xl border p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 text-sm">Products</h2>
            <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: "", unit: "SHEETS", pricePerUnit: "" })}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Row
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="pb-2 text-left text-xs text-slate-500 font-medium">Product</th>
                  <th className="pb-2 text-left text-xs text-slate-500 font-medium w-24">Qty</th>
                  <th className="pb-2 text-left text-xs text-slate-500 font-medium w-24">Unit</th>
                  <th className="pb-2 text-left text-xs text-slate-500 font-medium w-28">Price/{currency}</th>
                  <th className="pb-2 text-left text-xs text-slate-500 font-medium w-24">Sq.M</th>
                  <th className="pb-2 text-right text-xs text-slate-500 font-medium w-28">Amount</th>
                  <th className="pb-2 w-8" />
                </tr>
              </thead>
              <tbody>
                {fields.map((field, i) => {
                  const qty = parseFloat(watchedItems?.[i]?.quantity) || 0;
                  const price = parseFloat(watchedItems?.[i]?.pricePerUnit) || 0;
                  const pId = watchedItems?.[i]?.productId;
                  const { sqm } = getAutoCalcs(pId, qty);
                  const amount = qty * price;
                  return (
                    <tr key={field.id} className="border-b last:border-0">
                      <td className="py-1.5 pr-2">
                        {/* key = productId so Select re-mounts when enquiry auto-fills */}
                        <Select
                          key={`prod-${i}-${pId || "empty"}-${(products as Array<unknown>).length}`}
                          defaultValue={pId || undefined}
                          onValueChange={(v) => {
                            setValue(`items.${i}.productId`, v);
                            if (pricingMap[v] != null) {
                              setValue(`items.${i}.pricePerUnit`, String(pricingMap[v]));
                            }
                          }}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Select product..." />
                          </SelectTrigger>
                          <SelectContent>
                            {(products as Array<Record<string, string>>).map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.productCode} — {p.productName}
                                {pricingMap[p.id] != null ? ` (${pricingMap[p.id]})` : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-1.5 pr-2">
                        <Input {...register(`items.${i}.quantity`)} type="number" className="h-8 text-xs" />
                      </td>
                      <td className="py-1.5 pr-2">
                        <Select defaultValue="SHEETS" onValueChange={(v) => setValue(`items.${i}.unit`, v)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="SHEETS">SHEETS</SelectItem>
                            <SelectItem value="SQM">SQM</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-1.5 pr-2">
                        <Input {...register(`items.${i}.pricePerUnit`)} type="number" step="0.01" className="h-8 text-xs" />
                      </td>
                      <td className="py-1.5 pr-2 text-xs text-slate-500">
                        {sqm > 0 ? sqm.toFixed(2) : "—"}
                      </td>
                      <td className="py-1.5 pr-2 text-right font-semibold text-slate-800 text-xs">
                        {amount > 0 ? formatCurrency(amount, currency) : "—"}
                      </td>
                      <td className="py-1.5">
                        {fields.length > 1 && (
                          <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(i)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Freight / Insurance + Totals */}
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-slate-800 text-sm mb-4">Freight & Insurance</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>Freight ({currency})</Label>
              <Input {...register("freightAmount")} type="number" step="0.01" className="mt-1" />
            </div>
            <div>
              <Label>Insurance ({currency})</Label>
              <Input {...register("insuranceAmount")} type="number" step="0.01" className="mt-1" />
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">FOB Total</span>
              <span className="font-semibold">{formatCurrency(fob, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Freight</span>
              <span>{formatCurrency(freight, currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Insurance</span>
              <span>{formatCurrency(insurance, currency)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-semibold text-slate-800">CIF Total</span>
              <span className="font-bold text-lg">{formatCurrency(cif, currency)}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-xl border p-5">
          <Label>Notes / Remarks</Label>
          <Textarea {...register("notes")} rows={3} className="mt-1" placeholder="Additional notes or conditions..." />
        </div>

        <div className="flex justify-end gap-3">
          <Link href="/quotations">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Creating..." : "Create Document"}
          </Button>
        </div>
      </form>
    </div>
  );
}
