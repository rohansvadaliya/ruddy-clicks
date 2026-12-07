"use client";
import { useEffect, useState } from "react";

type Client = { id: string; name: string; mobile?: string };
type PaymentItem = {
  id: string;
  date: string;
  occasion: string;
  project_number: string;
  reason: string;
  price: number;
  payment_status: "PAID" | "UNPAID";
};

function fmt(dateStr: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PaymentsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const d = new Date();
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    fetch("/api/clients")
      .then((r) => r.json())
      .then((d) => setClients(Array.isArray(d) ? d : d.clients || []))
      .catch(() => setClients([]));
  }, []);

  const fetchPayments = async () => {
    if (!selectedClient || !selectedMonth) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ clientId: selectedClient, month: selectedMonth });
      const res = await fetch(`/api/payments?${params}`);
      const data = await res.json();
      setPayments(Array.isArray(data) ? data : data.payments || data.work || []);
    } catch {
      setPayments([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClient, selectedMonth]);

  const totalAmt = payments.reduce((s, p) => s + (p.price || 0), 0);
  const paidAmt = payments.filter((p) => p.payment_status === "PAID").reduce((s, p) => s + (p.price || 0), 0);
  const unpaidAmt = payments.filter((p) => p.payment_status === "UNPAID").reduce((s, p) => s + (p.price || 0), 0);

  const handleToggle = async (item: PaymentItem) => {
    const newStatus = item.payment_status === "PAID" ? "UNPAID" : "PAID";
    await fetch(`/api/work/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_status: newStatus }),
    });
    fetchPayments();
  };

  const inputCls = "border border-gray-300 rounded-lg px-3 py-2 text-sm w-full outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white";

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold" style={{ color: "#1a5c38" }}>Payments</h1>

      {/* Selectors */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
          <div>
            <label className="block text-xs text-gray-500 mb-1 font-medium uppercase tracking-wide">Client</label>
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              className={inputCls}
            >
              <option value="">Select a client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 font-medium uppercase tracking-wide">Month</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {selectedClient && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Total Amount", value: "₹" + totalAmt.toLocaleString("en-IN") },
            { label: "Paid Amount", value: "₹" + paidAmt.toLocaleString("en-IN") },
            { label: "Unpaid Amount", value: "₹" + unpaidAmt.toLocaleString("en-IN") },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <div
                className="text-2xl font-bold leading-tight"
                style={{ color: "#1a5c38", fontVariantNumeric: "tabular-nums" }}
              >
                {loading ? <span className="animate-pulse text-gray-300">—</span> : s.value}
              </div>
              <div className="text-xs text-gray-500 mt-1 font-medium uppercase tracking-wide">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Payments Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        {!selectedClient ? (
          <div className="text-sm text-gray-400 py-10 text-center">Select a client to view payment records.</div>
        ) : loading ? (
          <div className="text-sm text-gray-400 py-10 text-center">Loading…</div>
        ) : payments.length === 0 ? (
          <div className="text-sm text-gray-400 py-10 text-center">No records found for this client and month.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[500px]">
              <thead>
                <tr>
                  {["Date", "Occasion", "Project No.", "Work Details", "Price", "Status", "Action"].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmt(p.date)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{p.occasion}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{p.project_number}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate">{p.reason}</td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap" style={{ fontVariantNumeric: "tabular-nums" }}>
                      ₹{(p.price || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      {p.payment_status === "PAID" ? (
                        <span className="inline-flex items-center bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-medium">
                          Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center bg-gray-100 text-gray-500 text-xs px-2.5 py-1 rounded-full font-medium border border-gray-200">
                          Unpaid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                      <button
                        onClick={() => handleToggle(p)}
                        className="text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
                        style={
                          p.payment_status === "PAID"
                            ? { background: "#f3f4f6", color: "#6b7280", border: "1px solid #e5e7eb" }
                            : { background: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0" }
                        }
                      >
                        {p.payment_status === "PAID" ? "Mark Unpaid" : "Mark Paid"}
                      </button>
                      </div>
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
