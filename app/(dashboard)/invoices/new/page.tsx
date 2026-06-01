"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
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
  customerId: z.string().min(1),
  quotationId: z.string().optional(),
  dispatchId: z.string().optional(),
  invoiceDate: z.string(),
  consignee: z.string().optional(),
  notifyParty: z.string().optional(),
  countryOfOrigin: z.string().default("India"),
  portOfLoading: z.string().optional(),
  portOfDischarge: z.string().optional(),
  vesselDetails: z.string().optional(),
  paymentTerms: z.string().optional(),
  currency: z.string().default("USD"),
  freightAmount: z.string().default("0"),
  insuranceAmount: z.string().default("0"),
  advLicenseRefs: z.string().optional(),
  declarations: z.string().optional(),
  bankName: z.string().optional(),
  bankAcctName: z.string().optional(),
  bankAcctNo: z.string().optional(),
  swiftCode: z.string().optional(),
  bankBranch: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.string(),
    unit: z.string().default("SHEETS"),
    sqm: z.string().optional(),
    netWeight: z.string().optional(),
    grossWeight: z.string().optional(),
    pricePerSqm: z.string().optional(),
    totalValue: z.string().optional(),
  })).min(1),
});

type FormData = z.infer<typeof schema>;

export default function NewInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const preDispatchId = searchParams.get("dispatchId") ?? "";
  const preQuotationId = searchParams.get("quotationId") ?? "";

  const { data: dispatch } = useQuery({
    queryKey: ["dispatch", preDispatchId],
    queryFn: () => fetch(`/api/dispatches/${preDispatchId}`).then((r) => r.json()),
    enabled: !!preDispatchId,
  });

  const { data: quotation } = useQuery({
    queryKey: ["quotation", preQuotationId],
    queryFn: () => fetch(`/api/quotations/${preQuotationId}`).then((r) => r.json()),
    enabled: !!preQuotationId,
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products?active=true").then((r) => r.json()),
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: () => fetch("/api/customers?active=true").then((r) => r.json()),
  });

  const { data: licenses = [] } = useQuery({
    queryKey: ["advance-licenses"],
    queryFn: () => fetch("/api/advance-licenses").then((r) => r.json()),
  });

  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      invoiceDate: new Date().toISOString().split("T")[0],
      currency: "USD",
      freightAmount: "0",
      insuranceAmount: "0",
      countryOfOrigin: "India",
      items: [{ productId: "", quantity: "", unit: "SHEETS" }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = watch("items");
  const currency = watch("currency") ?? "USD";

  // Auto-fill from dispatch
  useEffect(() => {
    if (dispatch && !dispatch.error) {
      setValue("dispatchId", preDispatchId);
      setValue("quotationId", dispatch.quotation?.id || preQuotationId);
      setValue("customerId", dispatch.quotation?.customerId || "");
      setValue("portOfLoading", dispatch.quotation?.portOfLoading || "");
      setValue("portOfDischarge", dispatch.quotation?.portOfDischarge || "");
      setValue("paymentTerms", dispatch.quotation?.paymentTerms || "");
      setValue("currency", dispatch.quotation?.currency || "USD");
      setValue("freightAmount", String(dispatch.quotation?.freightAmount || 0));
      setValue("insuranceAmount", String(dispatch.quotation?.insuranceAmount || 0));
      // Build price map from quotation items
      const piItems = (dispatch.quotation?.items ?? []) as Array<Record<string, unknown>>;
      const priceMap: Record<string, number> = {};
      piItems.forEach((i) => {
        const pid = (i.product as Record<string, string>)?.id || i.productId as string;
        priceMap[pid] = i.pricePerUnit as number;
      });
      // Pre-fill items from dispatch with prices from PI
      if (dispatch.items?.length) {
        const filledItems = dispatch.items.map((item: Record<string, unknown>) => {
          const productId = (item.product as Record<string, string>)?.id || item.productId as string;
          const price = priceMap[productId];
          const qty = Number(item.quantity) || 0;
          const totalVal = price && qty ? (qty * price).toFixed(2) : "";
          return {
            productId,
            quantity: String(item.quantity),
            unit: item.unit as string || "SHEETS",
            sqm: item.sqm ? String(item.sqm) : "",
            netWeight: item.netWeight ? String(item.netWeight) : "",
            grossWeight: item.grossWeight ? String(item.grossWeight) : "",
            pricePerSqm: price ? String(price) : "",
            totalValue: totalVal,
          };
        });
        setValue("items", filledItems);
      }
    }
  }, [dispatch, preDispatchId]);

  useEffect(() => {
    if (quotation && !quotation.error && !preDispatchId) {
      setValue("quotationId", preQuotationId);
      setValue("customerId", quotation.customerId || "");
      setValue("portOfLoading", quotation.portOfLoading || "");
      setValue("portOfDischarge", quotation.portOfDischarge || "");
      setValue("paymentTerms", quotation.paymentTerms || "");
      setValue("currency", quotation.currency || "USD");
      setValue("freightAmount", String(quotation.freightAmount || 0));
      setValue("insuranceAmount", String(quotation.insuranceAmount || 0));
    }
  }, [quotation, preQuotationId, preDispatchId]);

  const fob = watchedItems?.reduce((s, item) => {
    // totalValue if set, else qty × price
    const total = parseFloat(item.totalValue || "0") || (parseFloat(item.quantity || "0") * parseFloat(item.pricePerSqm || "0"));
    return s + total;
  }, 0) ?? 0;
  const freight = parseFloat(watch("freightAmount") || "0");
  const insurance = parseFloat(watch("insuranceAmount") || "0");
  const cif = fob + freight + insurance;

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          dispatchId: data.dispatchId || null,
          quotationId: data.quotationId || null,
          freightAmount: parseFloat(data.freightAmount),
          insuranceAmount: parseFloat(data.insuranceAmount),
          items: data.items.map((item) => ({
            productId: item.productId,
            quantity: parseFloat(item.quantity),
            unit: item.unit,
            sqm: item.sqm ? parseFloat(item.sqm) : null,
            netWeight: item.netWeight ? parseFloat(item.netWeight) : null,
            grossWeight: item.grossWeight ? parseFloat(item.grossWeight) : null,
            pricePerSqm: item.pricePerSqm ? parseFloat(item.pricePerSqm) : null,
            totalValue: item.totalValue
              ? parseFloat(item.totalValue)
              : item.sqm && item.pricePerSqm
              ? parseFloat(item.sqm) * parseFloat(item.pricePerSqm)
              : null,
          })),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: `Invoice created: ${data.invoiceNo}` });
      router.push(`/invoices/${data.id}`);
    },
    onError: () => toast({ title: "Error creating invoice", variant: "destructive" }),
  });

  return (
    <div className="p-6 max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/invoices">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-xl font-semibold text-slate-900">New Commercial Invoice</h1>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-slate-800 text-sm">Invoice Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Customer *</Label>
              <Select onValueChange={(v) => setValue("customerId", v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select customer..." />
                </SelectTrigger>
                <SelectContent>
                  {(customers as Array<Record<string, string>>).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.companyName} — {c.country}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Invoice Date *</Label>
              <Input {...register("invoiceDate")} type="date" className="mt-1" />
            </div>
            <div>
              <Label>Currency</Label>
              <Select defaultValue="USD" onValueChange={(v) => setValue("currency", v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["USD", "EUR", "GBP", "AED"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Country of Origin</Label>
              <Input {...register("countryOfOrigin")} className="mt-1" defaultValue="India" />
            </div>
            <div>
              <Label>Port of Loading</Label>
              <Input {...register("portOfLoading")} className="mt-1" placeholder="e.g. Nhava Sheva, INNSA" />
            </div>
            <div>
              <Label>Port of Discharge</Label>
              <Input {...register("portOfDischarge")} className="mt-1" placeholder="e.g. Jebel Ali" />
            </div>
            <div>
              <Label>Payment Terms</Label>
              <Input {...register("paymentTerms")} className="mt-1" />
            </div>
            <div>
              <Label>Vessel / Flight Details</Label>
              <Input {...register("vesselDetails")} className="mt-1" placeholder="Vessel name, voyage no..." />
            </div>
            <div className="col-span-2">
              <Label>Consignee</Label>
              <Textarea {...register("consignee")} rows={2} className="mt-1" placeholder="If different from customer..." />
            </div>
            <div className="col-span-2">
              <Label>Notify Party</Label>
              <Textarea {...register("notifyParty")} rows={2} className="mt-1" />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="bg-white rounded-xl border p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 text-sm">Invoice Items</h2>
            <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: "", unit: "SHEETS" })}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="pb-2 text-left text-xs text-slate-500">Product</th>
                  <th className="pb-2 text-left text-xs text-slate-500 w-16">Qty</th>
                  <th className="pb-2 text-left text-xs text-slate-500 w-20">Sq.M</th>
                  <th className="pb-2 text-left text-xs text-slate-500 w-20">Net Wt</th>
                  <th className="pb-2 text-left text-xs text-slate-500 w-20">Rate/Sheet ({currency})</th>
                  <th className="pb-2 text-right text-xs text-slate-500 w-24">Value</th>
                  <th className="pb-2 w-8" />
                </tr>
              </thead>
              <tbody>
                {fields.map((field, i) => {
                  const qty = parseFloat(watchedItems?.[i]?.quantity || "0") || 0;
                  const rate = parseFloat(watchedItems?.[i]?.pricePerSqm || "0") || 0;
                  const explicitTotal = parseFloat(watchedItems?.[i]?.totalValue || "0") || 0;
                  const total = explicitTotal || qty * rate;
                  return (
                    <tr key={field.id} className="border-b last:border-0">
                      <td className="py-1.5 pr-2">
                        <Select
                          key={`inv-prod-${i}-${watchedItems?.[i]?.productId || "empty"}-${(products as Array<unknown>).length}`}
                          defaultValue={watchedItems?.[i]?.productId || undefined}
                          onValueChange={(v) => setValue(`items.${i}.productId`, v)}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Product..." />
                          </SelectTrigger>
                          <SelectContent>
                            {(products as Array<Record<string, string>>).map((p) => (
                              <SelectItem key={p.id} value={p.id}>{p.productCode} — {p.productName}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-1.5 pr-2">
                        <Input {...register(`items.${i}.quantity`)} type="number" className="h-8 text-xs" />
                      </td>
                      <td className="py-1.5 pr-2">
                        <Input {...register(`items.${i}.sqm`)} type="number" step="0.001" className="h-8 text-xs" />
                      </td>
                      <td className="py-1.5 pr-2">
                        <Input {...register(`items.${i}.netWeight`)} type="number" step="0.01" className="h-8 text-xs" />
                      </td>
                      <td className="py-1.5 pr-2">
                        <Input {...register(`items.${i}.pricePerSqm`)} type="number" step="0.01" className="h-8 text-xs" />
                      </td>
                      <td className="py-1.5 pr-2 text-right text-xs font-semibold text-slate-700">
                        {total > 0 ? formatCurrency(total, currency) : "—"}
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

        {/* Freight + Totals */}
        <div className="bg-white rounded-xl border p-5">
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
              <span className="text-slate-500">FOB</span>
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
              <span className="font-bold">CIF Total</span>
              <span className="font-bold text-lg text-blue-700">{formatCurrency(cif, currency)}</span>
            </div>
          </div>
        </div>

        {/* Bank Details */}
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 text-sm">Bank Details</h2>
            <span className="text-xs text-slate-400">Pre-filled from company defaults — editable</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Bank Name</Label>
              <Input {...register("bankName")} className="mt-1" defaultValue="HDFC BANK LTD" />
            </div>
            <div>
              <Label>Account Name</Label>
              <Input {...register("bankAcctName")} className="mt-1" defaultValue="SURFICA INDIA LIMITED" />
            </div>
            <div>
              <Label>Account Number</Label>
              <Input {...register("bankAcctNo")} className="mt-1" defaultValue="99908991899199" />
            </div>
            <div>
              <Label>SWIFT Code</Label>
              <Input {...register("swiftCode")} className="mt-1" defaultValue="HDFCINBBXXX" />
            </div>
            <div className="col-span-2">
              <Label>IFSC / Branch</Label>
              <Input {...register("bankBranch")} className="mt-1" placeholder="HDFC0001234 — Branch Name" />
            </div>
          </div>
        </div>

        {/* Advance License + Declaration */}
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-slate-800 text-sm">Compliance</h2>
          <div>
            <Label>Advance License Reference(s)</Label>
            <Input {...register("advLicenseRefs")} className="mt-1" placeholder="Enter license number(s), comma-separated" />
            {(licenses as Array<Record<string, string>>).length > 0 && (
              <p className="text-xs text-slate-400 mt-1">
                Active licenses: {(licenses as Array<Record<string, string>>).map((l) => l.licenseNumber).join(", ")}
              </p>
            )}
          </div>
          <div>
            <Label>Declaration</Label>
            <Textarea
              {...register("declarations")}
              rows={3}
              className="mt-1"
              placeholder="We hereby certify that the goods described herein are of Indian origin..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link href="/invoices"><Button variant="outline">Cancel</Button></Link>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Creating..." : "Generate Invoice"}
          </Button>
        </div>
      </form>
    </div>
  );
}
