"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useEffect, useState } from "react";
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
import Link from "next/link";

const schema = z.object({
  quotationId: z.string().min(1),
  dispatchDate: z.string(),
  containerNo: z.string().optional(),
  sealNo: z.string().optional(),
  packageCount: z.string().optional(),
  grossWeight: z.string().optional(),
  netWeight: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.string(),
    unit: z.string().default("SHEETS"),
    sqm: z.string().optional(),
    netWeight: z.string().optional(),
    grossWeight: z.string().optional(),
  })).min(1),
});

type FormData = z.infer<typeof schema>;

export default function NewDispatchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const preQuotationId = searchParams.get("quotationId") ?? "";

  const [selectedQuotationId, setSelectedQuotationId] = useState(preQuotationId);

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products?active=true").then((r) => r.json()),
  });

  const { data: quotations = [] } = useQuery({
    queryKey: ["quotations-pi"],
    queryFn: () => fetch("/api/quotations?type=PI").then((r) => r.json()),
  });

  const { data: selectedPI } = useQuery({
    queryKey: ["quotation", selectedQuotationId],
    queryFn: () => fetch(`/api/quotations/${selectedQuotationId}`).then((r) => r.json()),
    enabled: !!selectedQuotationId,
  });

  const productMap = Object.fromEntries((products as Array<Record<string, unknown>>).map((p) => [p.id as string, p]));

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      quotationId: preQuotationId,
      dispatchDate: new Date().toISOString().split("T")[0],
      items: [{ productId: "", quantity: "", unit: "SHEETS" }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = watch("items");

  const autoCalcItem = (productId: string, qty: number) => {
    const p = productMap[productId];
    if (!p || !qty) return { sqm: "", netWeight: "", grossWeight: "" };
    const sqm = ((p.sqmPerSheet as number) ?? 0) * qty;
    const netWt = ((p.weightPerSheet as number) ?? 0) * qty;
    const grossWt = netWt * 1.05;
    return {
      sqm: sqm > 0 ? sqm.toFixed(3) : "",
      netWeight: netWt > 0 ? netWt.toFixed(2) : "",
      grossWeight: grossWt > 0 ? grossWt.toFixed(2) : "",
    };
  };

  // Auto-fill items from selected PI
  const piFilledRef = useRef<string | null>(null);

  useEffect(() => {
    if (selectedPI && !selectedPI.error && selectedPI.items?.length && piFilledRef.current !== selectedPI.id) {
      piFilledRef.current = selectedPI.id;
      const filledItems = (selectedPI.items as Array<Record<string, unknown>>).map((item: Record<string, unknown>) => {
        const productId = (item.product as Record<string, string>)?.id || item.productId as string;
        const qty = Number(item.quantity) || 0;
        const calcs = autoCalcItem(productId, qty);
        return {
          productId,
          quantity: String(item.quantity),
          unit: item.unit as string || "SHEETS",
          sqm: calcs.sqm || "",
          netWeight: calcs.netWeight || "",
          grossWeight: calcs.grossWeight || "",
        };
      });
      setValue("items", filledItems as FormData["items"]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPI]);

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const res = await fetch("/api/dispatches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          packageCount: data.packageCount ? parseInt(data.packageCount) : null,
          grossWeight: data.grossWeight ? parseFloat(data.grossWeight) : null,
          netWeight: data.netWeight ? parseFloat(data.netWeight) : null,
          items: data.items.map((item) => ({
            productId: item.productId,
            quantity: parseFloat(item.quantity),
            unit: item.unit,
            sqm: item.sqm ? parseFloat(item.sqm) : null,
            netWeight: item.netWeight ? parseFloat(item.netWeight) : null,
            grossWeight: item.grossWeight ? parseFloat(item.grossWeight) : null,
          })),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: `Dispatch created: ${data.dispatchNo}` });
      router.push(`/dispatches`);
    },
    onError: () => toast({ title: "Error creating dispatch", variant: "destructive" }),
  });

  return (
    <div className="p-6 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/dispatches">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-xl font-semibold text-slate-900">New Dispatch Note</h1>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-slate-800 text-sm">Dispatch Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Proforma Invoice *</Label>
              <Select
                key={`pi-${(quotations as Array<unknown>).length}-${preQuotationId}`}
                defaultValue={preQuotationId}
                onValueChange={(v) => { setValue("quotationId", v); setSelectedQuotationId(v); }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select PI..." />
                </SelectTrigger>
                <SelectContent>
                  {(quotations as Array<Record<string, unknown>>).map((q) => (
                    <SelectItem key={q.id as string} value={q.id as string}>
                      {q.quotationNo as string} — {(q.customer as Record<string, string>)?.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Dispatch Date *</Label>
              <Input {...register("dispatchDate")} type="date" className="mt-1" />
            </div>
            <div>
              <Label>Container No.</Label>
              <Input {...register("containerNo")} className="mt-1" placeholder="e.g. MSCU1234567" />
            </div>
            <div>
              <Label>Seal No.</Label>
              <Input {...register("sealNo")} className="mt-1" placeholder="e.g. SL123456" />
            </div>
            <div>
              <Label>No. of Packages</Label>
              <Input {...register("packageCount")} type="number" className="mt-1" />
            </div>
            <div>
              <Label>Gross Weight (kg)</Label>
              <Input {...register("grossWeight")} type="number" step="0.01" className="mt-1" />
            </div>
            <div>
              <Label>Net Weight (kg)</Label>
              <Input {...register("netWeight")} type="number" step="0.01" className="mt-1" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 text-sm">Dispatched Items</h2>
            <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: "", unit: "SHEETS" })}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Row
            </Button>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="pb-2 text-left text-xs text-slate-500 font-medium">Product</th>
                <th className="pb-2 text-left text-xs text-slate-500 font-medium w-20">Qty</th>
                <th className="pb-2 text-left text-xs text-slate-500 font-medium w-24">Sq.M</th>
                <th className="pb-2 text-left text-xs text-slate-500 font-medium w-24">Net Wt</th>
                <th className="pb-2 text-left text-xs text-slate-500 font-medium w-24">Gross Wt</th>
                <th className="pb-2 w-8" />
              </tr>
            </thead>
            <tbody>
              {fields.map((field, i) => (
                <tr key={field.id} className="border-b last:border-0">
                  <td className="py-1.5 pr-2">
                    <Select
                      key={`dispatch-prod-${i}-${watchedItems?.[i]?.productId || "empty"}-${(products as Array<unknown>).length}`}
                      defaultValue={watchedItems?.[i]?.productId || undefined}
                      onValueChange={(v) => {
                        setValue(`items.${i}.productId`, v);
                        const qty = parseFloat(watchedItems?.[i]?.quantity) || 0;
                        const calcs = autoCalcItem(v, qty);
                        if (calcs.sqm) setValue(`items.${i}.sqm`, calcs.sqm);
                        if (calcs.netWeight) setValue(`items.${i}.netWeight`, calcs.netWeight);
                        if (calcs.grossWeight) setValue(`items.${i}.grossWeight`, calcs.grossWeight);
                      }}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Select product..." />
                      </SelectTrigger>
                      <SelectContent>
                        {(products as Array<Record<string, string>>).map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.productCode} — {p.productName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input
                      {...register(`items.${i}.quantity`)}
                      type="number"
                      className="h-8 text-xs"
                      onChange={(e) => {
                        const qty = parseFloat(e.target.value) || 0;
                        const pId = watchedItems?.[i]?.productId;
                        if (pId) {
                          const calcs = autoCalcItem(pId, qty);
                          if (calcs.sqm) setValue(`items.${i}.sqm`, calcs.sqm);
                          if (calcs.netWeight) setValue(`items.${i}.netWeight`, calcs.netWeight);
                          if (calcs.grossWeight) setValue(`items.${i}.grossWeight`, calcs.grossWeight);
                        }
                      }}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input {...register(`items.${i}.sqm`)} type="number" step="0.001" className="h-8 text-xs" />
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input {...register(`items.${i}.netWeight`)} type="number" step="0.01" className="h-8 text-xs" />
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input {...register(`items.${i}.grossWeight`)} type="number" step="0.01" className="h-8 text-xs" />
                  </td>
                  <td className="py-1.5">
                    {fields.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(i)}>
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border p-5">
          <Label>Notes</Label>
          <Textarea {...register("notes")} rows={2} className="mt-1" />
        </div>

        <div className="flex justify-end gap-3">
          <Link href="/dispatches"><Button variant="outline">Cancel</Button></Link>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Creating..." : "Create Dispatch Note"}
          </Button>
        </div>
      </form>
    </div>
  );
}
