"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  ClipboardList,
  Truck,
  Receipt,
  ShieldCheck,
  LogOut,
  Briefcase,
  ChevronRight,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type NavItem = { label: string; href: string; icon: React.ElementType };
type NavSection = { section: string; items: NavItem[] };

const navSections: NavSection[] = [
  {
    section: "",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Customers", href: "/customers", icon: Users },
      { label: "Products", href: "/products", icon: Package },
    ],
  },
  {
    section: "Export Flow",
    items: [
      { label: "Enquiries", href: "/enquiries", icon: ClipboardList },
      { label: "Proforma Invoices", href: "/quotations", icon: FileText },
      { label: "Work Orders", href: "/work-orders", icon: Briefcase },
      { label: "Dispatches", href: "/dispatches", icon: Truck },
      { label: "Invoices", href: "/invoices", icon: Receipt },
    ],
  },
  {
    section: "Compliance",
    items: [
      { label: "Advance Licenses", href: "/advance-licenses", icon: ShieldCheck },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 shrink-0 border-r bg-white flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-4 py-4 border-b">
        <Image src="/logo.png" alt="Surfica" width={148} height={28} className="object-contain object-left" priority />
        <p className="text-[10px] text-slate-400 mt-1.5 tracking-wide">Export Operations</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-3">
        {navSections.map((section) => (
          <div key={section.section}>
            {section.section && (
              <p className="px-3 mb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {section.section}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors group",
                      isActive
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {isActive && <ChevronRight className="w-3 h-3 opacity-60" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="border-t px-2 py-3">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-2.5 px-3 py-2 w-full rounded-lg text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
