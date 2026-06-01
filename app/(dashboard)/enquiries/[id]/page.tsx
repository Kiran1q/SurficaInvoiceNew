"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, FileText, Globe, Mail, Phone } from "lucide-react";
import Link from "next/link";

export default function EnquiryDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: enquiry, isLoading } = useQuery({
    queryKey: ["enquiry", id],
    queryFn: () => fetch(`/api/enquiries/${id}`).then((r) => r.json()),
  });

  if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
  if (!enquiry || enquiry.error) return <div className="p-8 text-slate-400">Enquiry not found.</div>;

  const customer = enquiry.customer;

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/enquiries">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold font-mono text-slate-900">{enquiry.enquiryNo}</h1>
              <StatusBadge status={enquiry.status} />
            </div>
            <p className="text-sm text-slate-500">{customer?.companyName} — {formatDate(enquiry.createdAt)}</p>
          </div>
        </div>
        <Link href={`/quotations/new?enquiryId=${id}&customerId=${customer?.id}`}>
          <Button size="sm" className="gap-1.5">
            <FileText className="w-4 h-4" /> Create Proforma Invoice
          </Button>
        </Link>
      </div>

      {/* Status guide */}
      {enquiry.quotations?.length === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-800">
          <span className="font-semibold">Next step: </span>
          Click <strong>Create Proforma Invoice</strong> to convert this enquiry into a PI. The customer and products will be auto-filled.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Customer</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            <p className="font-semibold text-slate-900">{customer?.companyName}</p>
            {customer?.contactPerson && (
              <p className="text-slate-600 flex items-center gap-1.5">
                <span className="text-slate-400 text-xs font-bold">P</span>{customer.contactPerson}
              </p>
            )}
            {customer?.email && (
              <p className="text-slate-600 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />{customer.email}
              </p>
            )}
            {customer?.phone && (
              <p className="text-slate-600 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />{customer.phone}
              </p>
            )}
            <p className="text-slate-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-400" />{customer?.country}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Enquiry Info</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Enquiry No.</span>
              <span className="font-mono font-semibold">{enquiry.enquiryNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={enquiry.status} />
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date</span>
              <span>{formatDate(enquiry.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">PIs created</span>
              <span className="font-semibold">{enquiry.quotations?.length ?? 0}</span>
            </div>
            {enquiry.notes && (
              <div className="pt-1">
                <span className="text-slate-500 block mb-1">Notes</span>
                <p className="text-slate-700 bg-slate-50 rounded p-2 text-xs">{enquiry.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Products */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="px-5 py-3 border-b bg-slate-50">
          <h2 className="text-sm font-semibold text-slate-800">Enquired Products</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-50">
              <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">#</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Product Code</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Product Name</th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">Quantity</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Unit</th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Notes</th>
            </tr>
          </thead>
          <tbody>
            {(enquiry.items ?? []).map((item: Record<string, unknown>, i: number) => {
              const product = item.product as Record<string, string>;
              return (
                <tr key={item.id as string} className="border-b last:border-0">
                  <td className="px-5 py-3 text-slate-400">{i + 1}</td>
                  <td className="px-3 py-3 font-mono text-xs font-semibold text-slate-700">{product?.productCode}</td>
                  <td className="px-3 py-3 font-medium text-slate-800">{product?.productName}</td>
                  <td className="px-3 py-3 text-right font-semibold">{item.quantity as number}</td>
                  <td className="px-3 py-3 text-slate-500">{item.unit as string}</td>
                  <td className="px-3 py-3 text-slate-500 text-xs">{(item.notes as string) || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Linked PIs */}
      {(enquiry.quotations ?? []).length > 0 && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="px-5 py-3 border-b bg-slate-50">
            <h2 className="text-sm font-semibold text-slate-800">Linked Proforma Invoices</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="px-5 py-2.5 text-left text-xs font-medium text-slate-500">PI No.</th>
                <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Version</th>
                <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Status</th>
                <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500">Date</th>
              </tr>
            </thead>
            <tbody>
              {(enquiry.quotations ?? []).map((q: Record<string, unknown>) => (
                <tr key={q.id as string} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link href={`/quotations/${q.id as string}`} className="font-mono text-xs font-semibold text-blue-700 hover:underline">
                      {q.quotationNo as string}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-slate-600">v{q.version as number}</td>
                  <td className="px-3 py-3"><StatusBadge status={q.status as string} /></td>
                  <td className="px-3 py-3 text-slate-400 text-xs">{formatDate(q.createdAt as string)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
