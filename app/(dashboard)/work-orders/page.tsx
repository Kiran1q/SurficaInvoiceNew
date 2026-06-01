"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { useToast } from "@/components/ui/use-toast";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

const WO_STATUSES = ["PENDING", "IN_PRODUCTION", "READY", "COMPLETED"];

const schema = z.object({
  quotationId: z.string().min(1),
  deadline: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.string(),
    unit: z.string().default("SHEETS"),
    instructions: z.string().optional(),
  })).min(1),
});

type FormData = z.infer<typeof schema>;

export default function WorkOrdersPage() {
  const [open, setOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const { toast } = useToast();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const newForId = searchParams.get("newFor");

  useEffect(() => {
    if (newForId) {
      reset();
      setValue("quotationId", newForId);
      setOpen(true);
    }
  }, [newForId]);

  const { data: workOrders = [], isLoading } = useQuery({
    queryKey: ["workorders", filterStatus],
    queryFn: () => fetch(`/api/work-orders?status=${filterStatus === "all" ? "" : filterStatus}`).then((r) => r.json()),
  });

  const { data: quotations = [] } = useQuery({
    queryKey: ["quotations-approved"],
    queryFn: () => fetch("/api/quotations?type=PI&status=SENT").then((r) => r.json()),
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products?active=true").then((r) => r.json()),
  });

  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { items: [{ productId: "", quantity: "", unit: "SHEETS" }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedQuotationId = watch("quotationId");

  // Auto-fill items from selected PI
  const selectedPI = (quotations as Array<Record<string, unknown>>).find((q) => q.id === watchedQuotationId);

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const res = await fetch("/api/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          items: data.items.map((i) => ({ ...i, quantity: parseFloat(i.quantity) })),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workorders"] });
      toast({ title: "Work order created" });
      setOpen(false);
      reset();
    },
  });

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/work-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    qc.invalidateQueries({ queryKey: ["workorders"] });
    toast({ title: "Status updated" });
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Work Orders</h1>
          <p className="text-sm text-slate-500">{workOrders.length} total</p>
        </div>
        <Button onClick={() => { reset(); setOpen(true); }} size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" /> New Work Order
        </Button>
      </div>

      <Select value={filterStatus} onValueChange={setFilterStatus}>
        <SelectTrigger className="w-44">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {WO_STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
        </SelectContent>
      </Select>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">WO No.</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Customer</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">PI Ref</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Products</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Deadline</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Status</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Next Step</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">Loading...</td></tr>
            ) : workOrders.length === 0 ? (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">No work orders found</td></tr>
            ) : (
              workOrders.map((wo: Record<string, unknown>) => (
                <tr key={wo.id as string} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">{wo.workOrderNo as string}</td>
                  <td className="px-3 py-3 font-medium text-slate-800">
                    {((wo.quotation as Record<string, Record<string, string>>)?.customer?.companyName)}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-500">
                    {(wo.quotation as Record<string, string>)?.quotationNo}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {((wo.items as Array<Record<string, Record<string, string>>>) ?? []).map((item) => (
                        <span key={item.id as unknown as string} className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                          {item.product?.productCode}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    {wo.deadline ? formatDate(wo.deadline as string) : "—"}
                  </td>
                  <td className="px-3 py-3">
                    <Select value={wo.status as string} onValueChange={(v) => updateStatus(wo.id as string, v)}>
                      <SelectTrigger className="h-7 text-xs w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {WO_STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-3 py-3">
                    <Link href={`/dispatches/new?quotationId=${(wo.quotation as Record<string, string>)?.id}`}>
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                        <Truck className="w-3 h-3" /> Create Dispatch
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Work Order</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <div className="space-y-4 py-2">
              <div>
                <Label>Linked Proforma Invoice *</Label>
                <Select onValueChange={(v) => {
                  setValue("quotationId", v);
                  const pi = (quotations as Array<Record<string, unknown>>).find((q) => q.id === v);
                  if (pi?.items) {
                    const piItems = pi.items as Array<Record<string, unknown>>;
                    const newItems = piItems.map((item) => ({
                      productId: (item.product as Record<string, string>)?.id || item.productId as string,
                      quantity: String(item.quantity),
                      unit: item.unit as string || "SHEETS",
                    }));
                    setValue("items", newItems as FormData["items"]);
                  }
                }}>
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
                <Label>Deadline</Label>
                <Input {...register("deadline")} type="date" className="mt-1" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Production Items</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: "", unit: "SHEETS" })}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add
                  </Button>
                </div>
                {fields.map((field, i) => (
                  <div key={field.id} className="flex gap-2 mb-2">
                    <Select
                      key={`wo-prod-${i}-${watch(`items.${i}.productId`) || "empty"}-${(products as Array<unknown>).length}`}
                      defaultValue={watch(`items.${i}.productId`) || undefined}
                      onValueChange={(v) => setValue(`items.${i}.productId`, v)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Product..." />
                      </SelectTrigger>
                      <SelectContent>
                        {(products as Array<Record<string, string>>).map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.productCode} — {p.productName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input {...register(`items.${i}.quantity`)} type="number" className="w-24" placeholder="Qty" />
                    <Input {...register(`items.${i}.instructions`)} className="w-32" placeholder="Notes" />
                    {fields.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)}>
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <Label>Notes</Label>
                <Textarea {...register("notes")} rows={2} className="mt-1" />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Creating..." : "Create Work Order"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
