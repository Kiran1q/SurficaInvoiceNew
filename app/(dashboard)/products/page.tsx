"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Pencil, Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";

const schema = z.object({
  productCode: z.string().min(1, "Required"),
  designNumber: z.string().optional(),
  productName: z.string().min(1, "Required"),
  finish: z.string().optional(),
  thickness: z.string().optional(),
  size: z.string().optional(),
  hsCode: z.string().optional(),
  sheetDimensions: z.string().optional(),
  sqmPerSheet: z.string().optional(),
  weightPerSheet: z.string().optional(),
  category: z.string().optional(),
  status: z.string().default("ACTIVE"),
});

type FormData = z.infer<typeof schema>;

export default function ProductsPage() {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importResult, setImportResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products", search],
    queryFn: () => fetch(`/api/products?search=${encodeURIComponent(search)}`).then((r) => r.json()),
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload = {
        ...data,
        sqmPerSheet: data.sqmPerSheet ? parseFloat(data.sqmPerSheet) : null,
        weightPerSheet: data.weightPerSheet ? parseFloat(data.weightPerSheet) : null,
      };
      const url = editId ? `/api/products/${editId}` : "/api/products";
      const method = editId ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast({ title: editId ? "Product updated" : "Product created" });
      setOpen(false);
      reset();
      setEditId(null);
    },
    onError: () => toast({ title: "Error", variant: "destructive" }),
  });

  const openEdit = (p: Record<string, unknown>) => {
    setEditId(p.id as string);
    Object.entries(p).forEach(([k, v]) => {
      if (v !== null && v !== undefined) setValue(k as keyof FormData, String(v));
    });
    setOpen(true);
  };

  const openNew = () => { setEditId(null); reset(); setOpen(true); };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/products/import", { method: "POST", body: fd });
      const result = await res.json();
      setImportResult(result);
      qc.invalidateQueries({ queryKey: ["products"] });
      toast({ title: `Import done: ${result.created} created, ${result.updated} updated` });
    } catch {
      toast({ title: "Import failed", variant: "destructive" });
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Product Master</h1>
          <p className="text-sm text-slate-500">{products.length} products</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/products/import" className="inline-flex">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="w-4 h-4" /> Template
            </Button>
          </a>
          <label className="inline-flex">
            <Button variant="outline" size="sm" className="gap-1.5" disabled={importing} asChild>
              <span>
                <Upload className="w-4 h-4" /> {importing ? "Importing..." : "Import Excel"}
              </span>
            </Button>
            <input ref={fileRef} type="file" accept=".xlsx,.csv" className="hidden" onChange={handleImport} />
          </label>
          <Button onClick={openNew} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> New Product
          </Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search by code, name, category..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Code</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Product Name</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Finish</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Size</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">HS Code</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Sq.M/Sheet</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Kg/Sheet</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Category</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Status</th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={10} className="px-5 py-12 text-center text-slate-400">Loading...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={10} className="px-5 py-12 text-center text-slate-400">No products found</td></tr>
            ) : (
              products.map((p: Record<string, unknown>) => (
                <tr key={p.id as string} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-sm font-semibold text-slate-900">{p.productCode as string}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-slate-800">{p.productName as string}</p>
                    {!!(p.designNumber) && <p className="text-xs text-slate-400">{p.designNumber as string}</p>}
                  </td>
                  <td className="px-3 py-3 text-slate-600">{(p.finish as string) || "—"}</td>
                  <td className="px-3 py-3 text-slate-600">{(p.size as string) || "—"}</td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-500">{(p.hsCode as string) || "—"}</td>
                  <td className="px-3 py-3 text-slate-700">
                    {p.sqmPerSheet ? (p.sqmPerSheet as number).toFixed(3) : "—"}
                  </td>
                  <td className="px-3 py-3 text-slate-700">
                    {p.weightPerSheet ? (p.weightPerSheet as number).toFixed(2) : "—"}
                  </td>
                  <td className="px-3 py-3">
                    {p.category ? <Badge variant="secondary" className="text-xs">{p.category as string}</Badge> : "—"}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={(p.status as string) === "ACTIVE" ? "success" : "muted"}>
                      {p.status as string}
                    </Badge>
                  </td>
                  <td className="px-3 py-3">
                    <button onClick={() => openEdit(p)} className="p-1 hover:bg-slate-100 rounded">
                      <Pencil className="w-3.5 h-3.5 text-slate-400" />
                    </button>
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
            <DialogTitle>{editId ? "Edit Product" : "New Product"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <div className="grid grid-cols-2 gap-4 py-2">
              <div>
                <Label>Product Code *</Label>
                <Input {...register("productCode")} className="mt-1" placeholder="e.g. 5127" />
                {errors.productCode && <p className="text-red-500 text-xs mt-1">{errors.productCode.message}</p>}
              </div>
              <div>
                <Label>Design Number</Label>
                <Input {...register("designNumber")} className="mt-1" />
              </div>
              <div className="col-span-2">
                <Label>Product Name *</Label>
                <Input {...register("productName")} className="mt-1" placeholder="e.g. LATTE WOOD VA" />
                {errors.productName && <p className="text-red-500 text-xs mt-1">{errors.productName.message}</p>}
              </div>
              <div>
                <Label>Finish</Label>
                <Input {...register("finish")} className="mt-1" placeholder="e.g. VA, VNR, GLOSSY" />
              </div>
              <div>
                <Label>Thickness</Label>
                <Input {...register("thickness")} className="mt-1" placeholder="e.g. 0.8mm" />
              </div>
              <div>
                <Label>Size</Label>
                <Input {...register("size")} className="mt-1" placeholder="e.g. 8x4" />
              </div>
              <div>
                <Label>Sheet Dimensions</Label>
                <Input {...register("sheetDimensions")} className="mt-1" placeholder="e.g. 2440x1220mm" />
              </div>
              <div>
                <Label>HS Code</Label>
                <Input {...register("hsCode")} className="mt-1" placeholder="e.g. 48239090" />
              </div>
              <div>
                <Label>Category</Label>
                <Input {...register("category")} className="mt-1" placeholder="e.g. Wood Series" />
              </div>
              <div>
                <Label>Sq.M per Sheet</Label>
                <Input {...register("sqmPerSheet")} type="number" step="0.001" className="mt-1" placeholder="e.g. 2.976" />
              </div>
              <div>
                <Label>Weight per Sheet (kg)</Label>
                <Input {...register("weightPerSheet")} type="number" step="0.01" className="mt-1" placeholder="e.g. 3.20" />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Saving..." : editId ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
