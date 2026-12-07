"use client";
import { useEffect, useState, useCallback } from "react";

type WorkItem = {
  id: string;
  date: string;
  client_name: string;
  occasion: string;
  project_number: string;
  price: number;
  payment_status: "PAID" | "UNPAID";
};

type FilterTab = "today" | "week" | "month" | "year" | "custom";

function getDateRange(tab: FilterTab): { from: string; to: string } {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  if (tab === "today") {
    const s = fmt(now);
    return { from: s, to: s };
  }
  if (tab === "week") {
    const day = now.getDay();
    const mon = new Date(now);
    mon.setDate(now.getDate() - ((day + 6) % 7));
    return { from: fmt(mon), to: fmt(now) };
  }
  if (tab === "month") {
    return { from: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`, to: fmt(now) };
  }
  if (tab === "year") {
    return { from: `${now.getFullYear()}-01-01`, to: fmt(now) };
  }
  return { from: "", to: "" };
}

function fmt(dateStr: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function rupee(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [workList, setWorkList] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchWork = useCallback(async () => {
    setLoading(true);
    let from = "";
    let to = "";
    if (activeTab === "custom") {
      from = customFrom;
      to = customTo;
    } else {
      const r = getDateRange(activeTab);
      from = r.from;
      to = r.to;
    }
    const params = new URLSearchParams({ sort: "desc" });
    if (from) params.set("dateFrom", from);
    if (to) params.set("dateTo", to);
    try {
      const res = await fetch(`/api/work?${params}`);
      const data = await res.json();
      setWorkList(Array.isArray(data) ? data : data.work || []);
    } catch {
      setWorkList([]);
    }
    setLoading(false);
  }, [activeTab, customFrom, customTo]);

  useEffect(() => {
    if (activeTab !== "custom" || (customFrom && customTo)) {
      fetchWork();
    }
  }, [fetchWork, activeTab, customFrom, customTo]);

  const totalProjects = workList.length;
  const totalRevenue = workList.reduce((s, w) => s + (w.price || 0), 0);
  const paidAmount = workList.filter((w) => w.payment_status === "PAID").reduce((s, w) => s + (w.price || 0), 0);
  const unpaidAmount = workList.filter((w) => w.payment_status === "UNPAID").reduce((s, w) => s + (w.price || 0), 0);

  const recent = [...workList].slice(0, 10);

  const tabs: { key: FilterTab; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "week", label: "This Week" },
    { key: "month", label: "This Month" },
    { key: "year", label: "This Year" },
    { key: "custom", label: "Custom" },
  ];

  return (
    <div className="space-y-6">
      {/* Title */}
      <h1 className="text-xl font-bold mb-1" style={{ color: "#1a5c38" }}>Dashboard</h1>

      {/* Filter Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-wrap gap-1 items-center">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className="px-4 py-1.5 rounded-lg text-sm font-medium transition-all"
              style={
                activeTab === t.key
                  ? { background: "#1a5c38", color: "#fff" }
                  : { background: "#f4f6f4", color: "#4b5563" }
              }
            >
              {t.label}
            </button>
          ))}
          {activeTab === "custom" && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 ml-0 sm:ml-2 mt-1 sm:mt-0 w-full sm:w-auto">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
              />
              <span className="text-gray-400 text-sm">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Projects", value: String(totalProjects), prefix: false, color: "#1a5c38" },
          { label: "Total Revenue", value: rupee(totalRevenue), prefix: true, color: "#1a5c38" },
          { label: "Paid Amount", value: rupee(paidAmount), prefix: true, color: "#15803d" },
          { label: "Unpaid Amount", value: rupee(unpaidAmount), prefix: true, color: "#b45309" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div
              className="text-2xl font-bold leading-tight"
              style={{ color: s.color, fontVariantNumeric: "tabular-nums" }}
            >
              {loading ? <span className="animate-pulse text-gray-300">—</span> : s.value}
            </div>
            <div className="text-xs text-gray-500 mt-1 font-medium uppercase tracking-wide">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Work Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-base font-semibold mb-4" style={{ color: "#1a5c38" }}>
          Recent Work {workList.length > 10 ? `(showing 10 of ${workList.length})` : `(${workList.length})`}
        </h2>
        {loading ? (
          <div className="text-sm text-gray-400 py-8 text-center">Loading…</div>
        ) : recent.length === 0 ? (
          <div className="text-sm text-gray-400 py-8 text-center">No work entries found for this period.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr>
                  {["Date", "Client", "Occasion", "Project No.", "Price", "Status"].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((w) => (
                  <tr key={w.id} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-700" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmt(w.date)}
                    </td>
                    <td className="px-4 py-3 font-medium" style={{ color: "#1a5c38" }}>
                      {w.client_name}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{w.occasion}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{w.project_number}</td>
                    <td className="px-4 py-3 text-gray-700" style={{ fontVariantNumeric: "tabular-nums" }}>
                      ₹{(w.price || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      {w.payment_status === "PAID" ? (
                        <span className="inline-flex items-center bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-medium">
                          Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center bg-gray-100 text-gray-500 text-xs px-2.5 py-1 rounded-full font-medium border border-gray-200">
                          Unpaid
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
