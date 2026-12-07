"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/work", label: "Daily Work" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/invoices", label: "Invoices" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <header style={{ background: "#1a5c38" }} className="sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4">
        {/* Brand row */}
        <div className="flex items-center justify-between pt-4 pb-3">
          <div className="flex flex-col select-none gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-white text-2xl font-bold tracking-tight" style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic" }}>Ruddy</span>
              <span className="text-white/50 text-xl font-thin">|</span>
              <span className="text-white text-xs font-semibold tracking-[0.25em] mt-0.5">CLICKS</span>
            </div>
            <span className="text-green-200 text-[10px] italic leading-tight tracking-wide">Priceless moments deserve professional hands.</span>
          </div>
          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden text-white p-1"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          {/* Desktop logout */}
          <button
            onClick={handleLogout}
            className="hidden md:block text-green-200 hover:text-white text-sm transition-colors"
          >
            Logout
          </button>
        </div>

        {/* Nav tabs – desktop */}
        <nav className="hidden md:flex gap-1 pb-0">
          {navItems.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className="px-4 py-2 text-sm font-medium rounded-t-md transition-colors"
                style={active
                  ? { background: "#f0f4f0", color: "#1a5c38" }
                  : { color: "rgba(255,255,255,0.80)" }}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Gold separator line */}
      <div style={{ height: "3px", background: "#c9a847" }} />

      {/* Mobile nav dropdown */}
      {menuOpen && (
        <nav
          className="md:hidden flex flex-col"
          style={{ background: "#134a2c" }}
        >
          {navItems.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className="px-5 py-3 text-sm font-medium border-b"
              style={{ color: "rgba(255,255,255,0.90)", borderColor: "rgba(255,255,255,0.08)" }}
            >
              {label}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            className="px-5 py-3 text-sm text-left"
            style={{ color: "rgba(255,255,255,0.70)" }}
          >
            Logout
          </button>
        </nav>
      )}
    </header>
  );
}
