"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, AlertTriangle, CheckCircle, XCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { formatDate } from "@/lib/utils";

const schema = z.object({
  licenseNumber: z.string().min(1),
  issueDate: z.string(),
  expiryDate: z.string(),
  notes: z.string().optional(),
  products: z.array(z.object({
    productId: z.string().min(1),
    allowedQuantity: z.string(),
    unit: z.string().default("SQM"),
  })).optional(),
});

type FormData = z.infer<typeof schema>;

function StatusIcon({ status }: { status: string }) {
  if (status === "ACTIVE") return <CheckCircle className="w-4 h-4 text-emerald-500" />;
  if (status === "EXPIRING") return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  return <XCircle className="w-4 h-4 text-red-500" />;
}

export default function AdvanceLicensesPage() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: licenses = [], isLoading } = useQuery({
    queryKey: ["advance-licenses"],
    queryFn: () => fetch("/api/advance-licenses").then((r) => r.json()),
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products").then((r) => r.json()),
  });

  const { register, handleSubmit, control, setValue, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { products: [{ productId: "", allowedQuantity: "", unit: "SQM" }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "products" });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const res = await fetch("/api/advance-licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          products: data.products?.map((p) => ({
            productId: p.productId,
            allowedQuantity: parseFloat(p.allowedQuantity),
            unit: p.unit,
          })),
        }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["advance-licenses"] });
      toast({ title: "License added" });
      setOpen(false);
      reset();
    },
  });

  const warnings = (licenses as Array<Record<string, unknown>>).filter(
    (l) => l.computedStatus === "EXPIRING" || l.computedStatus === "EXHAUSTED"
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Advance Licenses</h1>
          <p className="text-sm text-slate-500">{licenses.length} licenses</p>
        </div>
        <Button onClick={() => { reset(); setOpen(true); }} size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" /> Add License
        </Button>
      </div>

      {/* Warning Banner */}
      {warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold text-amber-800 text-sm">
              {warnings.length} license{warnings.length > 1 ? "s" : ""} need attention
            </p>
            <p className="text-xs text-amber-700 mt-0.5">
              {(warnings as Array<Record<string, string>>).map((w) => w.licenseNumber).join(", ")}
            </p>
          </div>
        </div>
      )}

      {/* License grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {isLoading ? (
          <div className="col-span-2 text-center py-12 text-slate-400">Loading...</div>
        ) : (licenses as Array<Record<string, unknown>>).map((lic) => {
          const licProds = (lic.products as Array<Record<string, number>>) ?? [];
          const totalAllowed = licProds.reduce((s, p) => s + p.allowedQuantity, 0);
          const totalUsed = licProds.reduce((s, p) => s + p.utilizedQty, 0);
          const pct = totalAllowed > 0 ? Math.min((totalUsed / totalAllowed) * 100, 100) : 0;
          const daysLeft = Math.ceil((new Date(lic.expiryDate as string).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          const statusColor = {
            ACTIVE: "success",
            EXPIRING: "warning",
            EXHAUSTED: "destructive",
            EXPIRED: "destructive",
          }[lic.computedStatus as string] ?? "muted";

          return (
            <div key={lic.id as string} className="bg-white rounded-xl border p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <StatusIcon status={lic.computedStatus as string} />
                  <div>
                    <p className="font-semibold text-slate-900">{lic.licenseNumber as string}</p>
                    <p className="text-xs text-slate-400">
                      {formatDate(lic.issueDate as string)} → {formatDate(lic.expiryDate as string)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusColor as "success" | "warning" | "destructive" | "muted"}>
                    {lic.computedStatus as string}
                  </Badge>
                  {daysLeft > 0 && (
                    <span className="text-xs text-slate-500">{daysLeft}d left</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Utilization</span>
                  <span>{totalUsed.toFixed(1)} / {totalAllowed.toFixed(1)} SQM ({pct.toFixed(0)}%)</span>
                </div>
                <Progress
                  value={pct}
                  className={`h-2 ${pct >= 90 ? "[&>div]:bg-red-500" : pct >= 70 ? "[&>div]:bg-amber-500" : "[&>div]:bg-emerald-500"}`}
                />
              </div>

              {licProds.length > 0 && (
                <div className="border-t pt-3 space-y-2">
                  {licProds.map((lp) => {
                    const lpPct = lp.allowedQuantity > 0 ? (lp.utilizedQty / lp.allowedQuantity) * 100 : 0;
                    const prod = (lp as unknown as Record<string, unknown>).product as Record<string, string>;
                    return (
                      <div key={lp.id as unknown as string} className="flex items-center gap-3 text-xs">
                        <span className="text-slate-600 w-32 truncate">{prod?.productCode} {prod?.productName}</span>
                        <div className="flex-1">
                          <Progress value={lpPct} className="h-1.5" />
                        </div>
                        <span className="text-slate-500 w-28 text-right">
                          {lp.utilizedQty.toFixed(1)} / {lp.allowedQuantity.toFixed(1)} {(lp as unknown as Record<string, string>).unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {(lic.notes as string) && (
                <p className="text-xs text-slate-400 italic">{lic.notes as string}</p>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Advance License</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <div className="space-y-4 py-2">
              <div>
                <Label>License Number *</Label>
                <Input {...register("licenseNumber")} className="mt-1" placeholder="e.g. 0510171234" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Issue Date *</Label>
                  <Input {...register("issueDate")} type="date" className="mt-1" />
                </div>
                <div>
                  <Label>Expiry Date *</Label>
                  <Input {...register("expiryDate")} type="date" className="mt-1" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Licensed Products</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", allowedQuantity: "", unit: "SQM" })}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add
                  </Button>
                </div>
                {fields.map((field, i) => (
                  <div key={field.id} className="flex gap-2 mb-2">
                    <Select onValueChange={(v) => setValue(`products.${i}.productId`, v)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Product..." />
                      </SelectTrigger>
                      <SelectContent>
                        {(products as Array<Record<string, string>>).map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.productCode} — {p.productName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input {...register(`products.${i}.allowedQuantity`)} type="number" className="w-24" placeholder="Qty" />
                    <Select defaultValue="SQM" onValueChange={(v) => setValue(`products.${i}.unit`, v)}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SQM">SQM</SelectItem>
                        <SelectItem value="SHEETS">SHEETS</SelectItem>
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
                <Input {...register("notes")} className="mt-1" />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Adding..." : "Add License"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
