"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, Trash2, X, Download } from "lucide-react";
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

const schema = z.object({
  customerId: z.string().min(1, "Select a customer"),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1, "Select product"),
    quantity: z.string().min(1),
    unit: z.string().default("SHEETS"),
    notes: z.string().optional(),
  })).min(1, "Add at least one product"),
});

type FormData = z.infer<typeof schema>;

const STATUSES = ["OPEN", "NEGOTIATION", "CONVERTED", "CLOSED"];

export default function EnquiriesPage() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: enquiries = [], isLoading } = useQuery({
    queryKey: ["enquiries", search, filterStatus],
    queryFn: () =>
      fetch(`/api/enquiries?search=${encodeURIComponent(search)}&status=${filterStatus === "all" ? "" : filterStatus}`).then((r) => r.json()),
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: () => fetch("/api/customers?active=true").then((r) => r.json()),
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products?active=true").then((r) => r.json()),
  });

  const { register, handleSubmit, control, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { items: [{ productId: "", quantity: "", unit: "SHEETS" }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = {
        ...data,
        items: data.items.map((item) => ({ ...item, quantity: parseFloat(item.quantity) })),
      };
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["enquiries"] });
      toast({ title: "Enquiry created" });
      setOpen(false);
      reset();
    },
    onError: () => toast({ title: "Error", variant: "destructive" }),
  });

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    qc.invalidateQueries({ queryKey: ["enquiries"] });
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Enquiries</h1>
          <p className="text-sm text-slate-500">{enquiries.length} total</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/enquiries/export" className="inline-flex">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="w-4 h-4" /> Export Excel
            </Button>
          </a>
          <Button onClick={() => { reset(); setOpen(true); }} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> New Enquiry
          </Button>
        </div>
      </div>

      <div className="flex gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Enquiry No.</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Customer</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Products</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Quotations</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Status</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Date</th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">Loading...</td></tr>
            ) : enquiries.length === 0 ? (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">No enquiries found</td></tr>
            ) : (
              enquiries.map((e: Record<string, unknown>) => (
                <tr key={e.id as string} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs font-medium text-blue-700">
                    <Link href={`/enquiries/${e.id as string}`} className="hover:underline">
                      {e.enquiryNo as string}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-slate-800">
                      {(e.customer as Record<string, string>)?.companyName}
                    </p>
                    <p className="text-xs text-slate-400">{(e.customer as Record<string, string>)?.country}</p>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {((e.items as Array<Record<string, Record<string, string>>>) ?? []).slice(0, 3).map((item) => (
                        <span key={item.id as unknown as string} className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                          {item.product?.productCode}
                        </span>
                      ))}
                      {((e.items as Array<unknown>) ?? []).length > 3 && (
                        <span className="text-xs text-slate-400">
                          +{((e.items as Array<unknown>) ?? []).length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    {(e._count as Record<string, number>)?.quotations ?? 0}
                  </td>
                  <td className="px-3 py-3">
                    <Select value={e.status as string} onValueChange={(v) => updateStatus(e.id as string, v)}>
                      <SelectTrigger className="h-7 text-xs w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400">{formatDate(e.createdAt as string)}</td>
                  <td className="px-3 py-3">
                    <Link href={`/quotations/new?enquiryId=${e.id as string}&customerId=${(e.customer as Record<string, string>)?.id}`}>
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                        Create PI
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
            <DialogTitle>New Enquiry</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <div className="space-y-4 py-2">
              <div>
                <Label>Customer *</Label>
                <Select onValueChange={(v) => setValue("customerId", v)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select customer..." />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c: Record<string, string>) => (
                      <SelectItem key={c.id} value={c.id}>{c.companyName} — {c.country}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.customerId && <p className="text-red-500 text-xs mt-1">{errors.customerId.message}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Products *</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: "", unit: "SHEETS" })}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Row
                  </Button>
                </div>
                {fields.map((field, i) => (
                  <div key={field.id} className="flex gap-2 mb-2">
                    <Select onValueChange={(v) => setValue(`items.${i}.productId`, v)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Product..." />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p: Record<string, string>) => (
                          <SelectItem key={p.id} value={p.id}>{p.productCode} — {p.productName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      {...register(`items.${i}.quantity`)}
                      placeholder="Qty"
                      type="number"
                      className="w-24"
                    />
                    <Select defaultValue="SHEETS" onValueChange={(v) => setValue(`items.${i}.unit`, v)}>
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SHEETS">SHEETS</SelectItem>
                        <SelectItem value="SQM">SQM</SelectItem>
                        <SelectItem value="KG">KG</SelectItem>
                      </SelectContent>
                    </Select>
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
                <Textarea {...register("notes")} rows={3} className="mt-1" />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Creating..." : "Create Enquiry"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
