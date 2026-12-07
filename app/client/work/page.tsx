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
  work_status: "completed" | "pending" | "cancelled";
}

interface TimelineEvent {
  id: string;
  event_title: string;
  description: string;
  event_date: string | null;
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

  // Timeline modal
  const [timelineWork, setTimelineWork] = useState<WorkEntry | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const openTimeline = async (w: WorkEntry) => {
    setTimelineWork(w);
    setTimelineEvents([]);
    setTimelineLoading(true);
    try {
      const res = await fetch(`/api/work/${w.id}/timeline`);
      const data = await res.json();
      setTimelineEvents(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
    setTimelineLoading(false);
  };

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
      if (statusFilter === "PAID" || statusFilter === "UNPAID") {
        entries = entries.filter((w) => w.payment_status === statusFilter);
      } else {
        entries = entries.filter((w) => w.work_status === statusFilter);
      }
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
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full outline-none focus:ring-2 focus:ring-green-500 bg-white"
            >
              <option value="All">All</option>
              <option value="PAID">Payment: Paid</option>
              <option value="UNPAID">Payment: Unpaid</option>
              <option value="completed">Work: Completed</option>
              <option value="pending">Work: Pending</option>
              <option value="cancelled">Work: Cancelled</option>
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
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Work</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Payment</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Timeline</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => (
                  <tr key={w.id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{fmtDate(w.date)}</td>
                    <td className="px-4 py-3 text-gray-700">{w.occasion}</td>
                    <td className="px-4 py-3 text-gray-700 font-mono">{w.project_number}</td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{fmt(Number(w.price))}</td>
                    <td className="px-4 py-3">
                      {w.work_status === "completed" ? (
                        <span className="inline-flex items-center bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-full font-medium border border-blue-200">Done</span>
                      ) : w.work_status === "cancelled" ? (
                        <span className="inline-flex items-center bg-red-50 text-red-600 text-xs px-2.5 py-1 rounded-full font-medium border border-red-200">Cancelled</span>
                      ) : (
                        <span className="inline-flex items-center bg-amber-50 text-amber-700 text-xs px-2.5 py-1 rounded-full font-medium border border-amber-200">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {w.payment_status === "PAID" ? (
                        <span className="inline-flex items-center bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-medium">Paid</span>
                      ) : (
                        <span className="inline-flex items-center bg-gray-100 text-gray-500 text-xs px-2.5 py-1 rounded-full font-medium border border-gray-200">Unpaid</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openTimeline(w)}
                        className="text-xs px-2.5 py-1 rounded-lg font-medium transition-colors"
                        style={{ background: "#f0f4f0", color: "#1a5c38", border: "1px solid #c8d8c8" }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Timeline Modal */}
      {timelineWork && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="rounded-t-xl px-5 py-4" style={{ background: "#1a5c38" }}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-white font-semibold">{timelineWork.occasion}</div>
                  <div className="text-green-200 text-xs mt-0.5 font-mono">{timelineWork.project_number}</div>
                </div>
                <button onClick={() => setTimelineWork(null)} className="text-green-200 hover:text-white text-2xl leading-none ml-4">&times;</button>
              </div>
            </div>
            <div style={{ height: "3px", background: "#c9a847" }} />

            <div className="p-5">
              <h3 className="text-sm font-semibold mb-4" style={{ color: "#1a5c38" }}>Project Timeline</h3>
              {timelineLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2" style={{ borderColor: "#1a5c38" }} />
                </div>
              ) : timelineEvents.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">No timeline events yet.</p>
              ) : (
                <div className="relative">
                  <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-green-200" />
                  <ul className="space-y-4 pl-10">
                    {timelineEvents.map((ev) => (
                      <li key={ev.id} className="relative">
                        <div className="absolute -left-7 w-3 h-3 rounded-full border-2 border-white mt-0.5" style={{ background: "#1a5c38" }} />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm text-gray-800">{ev.event_title}</span>
                            {ev.event_date && (
                              <span className="text-xs text-gray-400">{new Date(ev.event_date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                            )}
                          </div>
                          {ev.description && <p className="text-xs text-gray-500 mt-0.5">{ev.description}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="mt-5 flex justify-end">
                <button
                  onClick={() => setTimelineWork(null)}
                  className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
