import { Badge } from "@/components/ui/badge";

const STATUS_CONFIG: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info" | "muted" | "purple" }> = {
  // Enquiry
  OPEN: { label: "Open", variant: "info" },
  NEGOTIATION: { label: "Negotiation", variant: "warning" },
  CONVERTED: { label: "Converted", variant: "success" },
  CLOSED: { label: "Closed", variant: "muted" },
  // Proforma Invoice
  DRAFT: { label: "Draft", variant: "muted" },
  SENT: { label: "Sent", variant: "info" },
  APPROVED: { label: "Approved", variant: "success" },
  REVISED: { label: "Revised", variant: "warning" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
  // Work Order
  PENDING: { label: "Pending", variant: "muted" },
  IN_PRODUCTION: { label: "In Production", variant: "warning" },
  READY: { label: "Ready", variant: "purple" },
  COMPLETED: { label: "Completed", variant: "success" },
  // Customer / Product
  ACTIVE: { label: "Active", variant: "success" },
  INACTIVE: { label: "Inactive", variant: "muted" },
  // Advance License
  EXPIRING: { label: "Expiring Soon", variant: "warning" },
  EXHAUSTED: { label: "Exhausted", variant: "destructive" },
  EXPIRED: { label: "Expired", variant: "destructive" },
};

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? { label: status, variant: "muted" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
