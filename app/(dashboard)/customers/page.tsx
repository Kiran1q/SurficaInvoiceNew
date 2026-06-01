"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Globe, Mail, Phone, ExternalLink, Download, Trash2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import Link from "next/link";

const schema = z.object({
  companyName: z.string().min(1, "Required"),
  contactPerson: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional(),
  country: z.string().min(1, "Required"),
  address: z.string().optional(),
  shippingAddress: z.string().optional(),
  paymentTerms: z.string().optional(),
  incotermPref: z.string().optional(),
  currency: z.string().default("USD"),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const INCOTERMS = ["EXW", "FOB", "CIF", "CFR", "CPT", "CIP", "DAP", "DDP"];
const CURRENCIES = ["USD", "EUR", "GBP", "AED", "INR", "SGD", "AUD"];

export default function CustomersPage() {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteConflict, setDeleteConflict] = useState<{ enquiries: number; quotations: number; invoices: number } | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const params = new URLSearchParams({ search });
  if (countryFilter && countryFilter !== "all") params.set("country", countryFilter);

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ["customers", search, countryFilter],
    queryFn: () => fetch(`/api/customers?${params}`).then((r) => r.json()),
  });

  // Unique countries for filter
  const allCountries: string[] = Array.from(new Set((customers as Array<Record<string, string>>).map((c) => c.country))).sort() as string[];

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { currency: "USD" },
  });

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      const url = editId ? `/api/customers/${editId}` : "/api/customers";
      const method = editId ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      toast({ title: editId ? "Customer updated" : "Customer created" });
      setOpen(false);
      reset();
      setEditId(null);
    },
    onError: () => toast({ title: "Error", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, force }: { id: string; force: boolean }) => {
      const res = await fetch(`/api/customers/${id}?force=${force}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) return { error: data.error, counts: data.counts };
      return { success: true };
    },
    onSuccess: (data) => {
      if (data.error === "linked") {
        setDeleteConflict(data.counts);
      } else {
        qc.invalidateQueries({ queryKey: ["customers"] });
        toast({ title: "Customer deleted" });
        setDeleteTarget(null);
        setDeleteConflict(null);
      }
    },
  });

  const openEdit = (c: Record<string, string>) => {
    setEditId(c.id);
    Object.entries(c).forEach(([k, v]) => setValue(k as keyof FormData, v as string));
    setOpen(true);
  };

  const openNew = () => { setEditId(null); reset(); setOpen(true); };

  const handleExport = () => {
    window.location.href = `/api/customers/export?${params}`;
  };

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Customers</h1>
          <p className="text-sm text-slate-500">{(customers as unknown[]).length} registered customers</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExport}>
            <Download className="w-4 h-4" /> Export Excel
          </Button>
          <Button onClick={openNew} size="sm" className="gap-1.5">
            <Plus className="w-4 h-4" /> New Customer
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative max-w-sm flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search by name, email, contact..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={countryFilter} onValueChange={setCountryFilter}>
          <SelectTrigger className="w-44">
            <Globe className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
            <SelectValue placeholder="All countries" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Countries</SelectItem>
            {allCountries.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Company</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Contact</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Country</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Currency</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Incoterm</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-slate-500">Docs</th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">Loading...</td></tr>
            ) : (customers as unknown[]).length === 0 ? (
              <tr><td colSpan={7} className="px-5 py-12 text-center text-slate-400">No customers found</td></tr>
            ) : (
              (customers as Array<Record<string, unknown>>).map((c) => (
                <tr key={c.id as string} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{c.companyName as string}</p>
                    {(c.email as string) && (
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" />{c.email as string}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="text-slate-700">{(c.contactPerson as string) || "—"}</p>
                    {(c.phone as string) && (
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" />{c.phone as string}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="flex items-center gap-1.5 text-slate-700">
                      <Globe className="w-3.5 h-3.5 text-slate-400" />
                      {c.country as string}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <Badge variant="muted">{c.currency as string}</Badge>
                  </td>
                  <td className="px-3 py-3.5 text-slate-600">
                    {(c.incotermPref as string) || "—"}
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex gap-2 text-xs text-slate-500">
                      <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">
                        {(c._count as Record<string, number>)?.quotations ?? 0} PI
                      </span>
                      <span className="bg-green-50 text-green-700 px-1.5 py-0.5 rounded">
                        {(c._count as Record<string, number>)?.commercialInvoices ?? 0} INV
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-1">
                      <Link href={`/customers/${c.id}`} className="p-1.5 hover:bg-slate-100 rounded-lg">
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                      <button
                        onClick={() => openEdit(c as Record<string, string>)}
                        className="px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => { setDeleteTarget({ id: c.id as string, name: c.companyName as string }); setDeleteConflict(null); }}
                        className="p-1.5 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Customer" : "New Customer"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <div className="grid grid-cols-2 gap-4 py-2">
              <div className="col-span-2">
                <Label>Company Name *</Label>
                <Input {...register("companyName")} className="mt-1" />
                {errors.companyName && <p className="text-red-500 text-xs mt-1">{errors.companyName.message}</p>}
              </div>
              <div>
                <Label>Contact Person</Label>
                <Input {...register("contactPerson")} className="mt-1" />
              </div>
              <div>
                <Label>Country *</Label>
                <Input {...register("country")} className="mt-1" />
                {errors.country && <p className="text-red-500 text-xs mt-1">{errors.country.message}</p>}
              </div>
              <div>
                <Label>Email</Label>
                <Input {...register("email")} type="email" className="mt-1" />
              </div>
              <div>
                <Label>Phone</Label>
                <Input {...register("phone")} className="mt-1" />
              </div>
              <div className="col-span-2">
                <Label>Address</Label>
                <Textarea {...register("address")} rows={2} className="mt-1" />
              </div>
              <div className="col-span-2">
                <Label>Shipping Address</Label>
                <Textarea {...register("shippingAddress")} rows={2} className="mt-1" />
              </div>
              <div>
                <Label>Payment Terms</Label>
                <Input {...register("paymentTerms")} placeholder="e.g. 30% Advance, 70% BL" className="mt-1" />
              </div>
              <div>
                <Label>Preferred Incoterm</Label>
                <Select onValueChange={(v) => setValue("incotermPref", v)}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {INCOTERMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Currency</Label>
                <Select onValueChange={(v) => setValue("currency", v)} defaultValue="USD">
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Notes</Label>
                <Textarea {...register("notes")} rows={2} className="mt-1" />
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

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) { setDeleteTarget(null); setDeleteConflict(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Delete Customer
            </DialogTitle>
          </DialogHeader>
          {deleteConflict ? (
            <div className="space-y-3 py-2">
              <p className="text-sm text-slate-700">
                <strong>{deleteTarget?.name}</strong> has linked documents:
              </p>
              <ul className="text-sm text-slate-600 space-y-1 bg-amber-50 p-3 rounded-lg border border-amber-100">
                {deleteConflict.enquiries > 0 && <li>{deleteConflict.enquiries} enquiry/enquiries</li>}
                {deleteConflict.quotations > 0 && <li>{deleteConflict.quotations} proforma invoice(s)</li>}
                {deleteConflict.invoices > 0 && <li>{deleteConflict.invoices} commercial invoice(s)</li>}
              </ul>
              <p className="text-sm text-red-600 font-medium">
                Deleting will permanently remove the customer and all linked records. This cannot be undone.
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-600 py-2">
              Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDeleteTarget(null); setDeleteConflict(null); }}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate({ id: deleteTarget.id, force: !!deleteConflict })}
            >
              {deleteConflict ? "Force Delete Everything" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
