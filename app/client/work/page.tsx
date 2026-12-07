"use client";
import { useEffect, useState, useMemo } from "react";

interface WorkEntry {
  id: string;
  date: string;
  occasion: string;
  project_number: string;
  price: number;
  reason: string;
  payment_status: "PAID" | "UNPAID";
}

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ClientWorkPage() {
  const [work, setWork] = useState<WorkEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    fetch("/api/work")
      .then((r) => r.json())
      .then((data) => {
        setWork(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let entries = [...work].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    if (monthFilter) {
      entries = entries.filter((w) => w.date.startsWith(monthFilter));
    }
    if (statusFilter !== "All") {
      entries = entries.filter((w) => w.payment_status === statusFilter);
    }
    return entries;
  }, [work, monthFilter, statusFilter]);

  const total = filtered.reduce((s, w) => s + Number(w.price), 0);
  const paid = filtered.filter((w) => w.payment_status === "PAID").reduce((s, w) => s + Number(w.price), 0);
  const unpaid = total - paid;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "#1a5c38" }} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold mb-5" style={{ color: "#1a5c38" }}>My Work</h1>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="w-full sm:flex-1 sm:min-w-[180px]">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Month</label>
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full outline-none focus:ring-2 focus:ring-green-500 bg-white"
            />
          </div>
          <div className="w-full sm:flex-1 sm:min-w-[160px]">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Payment Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full outline-none focus:ring-2 focus:ring-green-500 bg-white"
            >
              <option value="All">All</option>
              <option value="PAID">Paid</option>
              <option value="UNPAID">Unpaid</option>
            </select>
          </div>
          {(monthFilter || statusFilter !== "All") && (
            <button
              onClick={() => { setMonthFilter(""); setStatusFilter("All"); }}
              className="text-sm text-gray-500 hover:text-gray-700 underline pb-2"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Entries", value: filtered.length.toString() },
          { label: "Total", value: fmt(total) },
          { label: "Paid", value: fmt(paid) },
          { label: "Unpaid", value: fmt(unpaid) },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">{s.label}</div>
            <div className="text-lg font-bold text-gray-800 mt-1">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        {filtered.length === 0 ? (
          <p className="text-sm text-gray-500 py-4 text-center">No work entries match the selected filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[450px]">
              <thead>
                <tr>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Date</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Occasion</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Project No.</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Price</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Reason</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => (
                  <tr key={w.id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{fmtDate(w.date)}</td>
                    <td className="px-4 py-3 text-gray-700">{w.occasion}</td>
                    <td className="px-4 py-3 text-gray-700 font-mono">{w.project_number}</td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{fmt(Number(w.price))}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs max-w-[200px] truncate">{w.reason || "—"}</td>
                    <td className="px-4 py-3">
                      {w.payment_status === "PAID" ? (
                        <span className="inline-flex items-center bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-medium">PAID</span>
                      ) : (
                        <span className="inline-flex items-center bg-gray-100 text-gray-500 text-xs px-2.5 py-1 rounded-full font-medium border border-gray-200">UNPAID</span>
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
