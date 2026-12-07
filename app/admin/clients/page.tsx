"use client";
import { useEffect, useState } from "react";
import ConfirmModal from "@/components/confirm-modal";

type Client = {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  created_at?: string;
};

type WorkEntry = {
  id: string;
  date: string;
  occasion: string;
  project_number: string;
  price: number;
  reason: string;
  payment_status: "PAID" | "UNPAID";
  work_status: "completed" | "pending" | "cancelled";
  invoice_number?: string;
};

function fmt(dateStr?: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtDate(dateStr?: string) {
  if (!dateStr) return "—";
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);

  // Add modal
  const [showAdd, setShowAdd] = useState(false);
  const [addName, setAddName] = useState("");
  const [addMobile, setAddMobile] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addError, setAddError] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // Edit modal
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editName, setEditName] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editError, setEditError] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  // Detail modal
  const [viewClient, setViewClient] = useState<Client | null>(null);
  const [viewWork, setViewWork] = useState<WorkEntry[]>([]);
  const [viewLoading, setViewLoading] = useState(false);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/clients");
      const data = await res.json();
      setClients(Array.isArray(data) ? data : []);
    } catch {
      setClients([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchClients(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");
    if (!addName.trim()) { setAddError("Name is required."); return; }
    setAddLoading(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: addName.trim(), mobile: addMobile.trim(), email: addEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "Failed to add client.");
      } else {
        setClients(prev => [...prev, { id: data.id, name: addName.trim(), mobile: addMobile.trim(), email: addEmail.trim() || undefined, created_at: data.created_at }]);
        setShowAdd(false);
        setAddName(""); setAddMobile(""); setAddEmail("");
      }
    } catch {
      setAddError("Network error.");
    }
    setAddLoading(false);
  };

  const openEdit = (c: Client) => {
    setEditingClient(c);
    setEditName(c.name);
    setEditMobile(c.mobile || "");
    setEditEmail(c.email || "");
    setEditError("");
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;
    setEditError("");
    setEditLoading(true);
    try {
      const res = await fetch(`/api/clients/${editingClient.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), mobile: editMobile.trim(), email: editEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Failed to update client.");
      } else {
        setClients(prev => prev.map(c => c.id === editingClient.id
          ? { ...c, name: editName.trim(), mobile: editMobile.trim(), email: editEmail.trim() || undefined }
          : c));
        setEditingClient(null);
      }
    } catch {
      setEditError("Network error.");
    }
    setEditLoading(false);
  };

  const [confirmState, setConfirmState] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);

  const handleDelete = (c: Client) => {
    setConfirmState({
      title: `Delete "${c.name}"?`,
      message: "All their work records will be preserved, but the client account will be removed.",
      onConfirm: async () => {
        setConfirmState(null);
        setClients(prev => prev.filter(cl => cl.id !== c.id));
        await fetch(`/api/clients/${c.id}`, { method: "DELETE" });
      },
    });
  };

  const openView = async (c: Client) => {
    setViewClient(c);
    setViewWork([]);
    setViewLoading(true);
    try {
      const res = await fetch(`/api/work?clientId=${c.id}&sort=desc`);
      const data = await res.json();
      setViewWork(Array.isArray(data) ? data : []);
    } catch {
      setViewWork([]);
    }
    setViewLoading(false);
  };

  // Compute client detail stats
  const totalAmt = viewWork.reduce((s, w) => s + (Number(w.price) || 0), 0);
  const paidAmt = viewWork.filter(w => w.payment_status === "PAID").reduce((s, w) => s + (Number(w.price) || 0), 0);
  const unpaidAmt = totalAmt - paidAmt;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold" style={{ color: "#1a5c38" }}>Clients</h1>
        <button
          onClick={() => { setShowAdd(true); setAddError(""); setAddName(""); setAddMobile(""); setAddEmail(""); }}
          className="text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          style={{ background: "#1a5c38" }}
        >
          + Add Client
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        {loading ? (
          <div className="text-sm text-gray-400 py-10 text-center">Loading…</div>
        ) : clients.length === 0 ? (
          <div className="text-sm text-gray-400 py-10 text-center">No clients yet. Add your first client.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[500px]">
              <thead>
                <tr>
                  {["Name", "Mobile", "Email", "Created", "Actions"].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-semibold" style={{ color: "#1a5c38" }}>{c.name}</td>
                    <td className="px-4 py-3 text-gray-700" style={{ fontVariantNumeric: "tabular-nums" }}>{c.mobile || "—"}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{c.email || "—"}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{fmt(c.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => openView(c)}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
                          style={{ background: "#f0f4f0", color: "#1a5c38", border: "1px solid #c8d8c8" }}
                        >
                          View Work
                        </button>
                        <button
                          onClick={() => openEdit(c)}
                          className="border border-gray-300 text-gray-700 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(c)}
                          className="bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
                        >
                          Delete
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

      {/* ── Add Client Modal ── */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold" style={{ color: "#1a5c38" }}>Add Client</h2>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="rc-label rc-label-required">Full Name</label>
                <input type="text" value={addName} onChange={(e) => setAddName(e.target.value)}
                  placeholder="Client full name" className="rc-input" autoFocus />
              </div>
              <div>
                <label className="rc-label">Mobile Number</label>
                <input type="tel" value={addMobile} onChange={(e) => setAddMobile(e.target.value)}
                  placeholder="e.g. 9876543210" className="rc-input" />
              </div>
              <div>
                <label className="rc-label">Email Address</label>
                <input type="email" value={addEmail} onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="client@email.com" className="rc-input" />
                <p className="text-xs text-gray-400 mt-1">Used for Google login access</p>
              </div>
              {addError && <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">{addError}</p>}
              <div className="flex gap-3 justify-end pt-1">
                <button type="button" onClick={() => setShowAdd(false)}
                  className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" disabled={addLoading}
                  className="text-white px-5 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ background: "#1a5c38" }}>
                  {addLoading ? "Adding…" : "Add Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Client Modal ── */}
      {editingClient && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold" style={{ color: "#1a5c38" }}>Edit Client</h2>
              <button onClick={() => setEditingClient(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="rc-label rc-label-required">Full Name</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="rc-input" />
              </div>
              <div>
                <label className="rc-label">Mobile Number</label>
                <input type="tel" value={editMobile} onChange={(e) => setEditMobile(e.target.value)} className="rc-input" />
              </div>
              <div>
                <label className="rc-label">Email Address</label>
                <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="client@email.com" className="rc-input" />
                <p className="text-xs text-gray-400 mt-1">Used for Google login access</p>
              </div>
              {editError && <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">{editError}</p>}
              <div className="flex gap-3 justify-end pt-1">
                <button type="button" onClick={() => setEditingClient(null)}
                  className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" disabled={editLoading}
                  className="text-white px-5 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ background: "#1a5c38" }}>
                  {editLoading ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Client Detail / View Work Modal ── */}
      {viewClient && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="rounded-t-xl px-6 py-5" style={{ background: "#1a5c38" }}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-white text-lg font-bold">{viewClient.name}</div>
                  <div className="flex flex-wrap gap-4 mt-1 text-sm text-green-200">
                    {viewClient.mobile && <span>📞 {viewClient.mobile}</span>}
                    {viewClient.email && <span>✉️ {viewClient.email}</span>}
                  </div>
                </div>
                <button onClick={() => setViewClient(null)} className="text-green-200 hover:text-white text-2xl leading-none ml-4">&times;</button>
              </div>
            </div>
            <div style={{ height: "3px", background: "#c9a847" }} />

            <div className="p-6 space-y-5">
              {/* Summary Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: "Total Amount", value: "₹" + totalAmt.toLocaleString("en-IN"), color: "#1a5c38" },
                  { label: "Paid", value: "₹" + paidAmt.toLocaleString("en-IN"), color: "#15803d" },
                  { label: "Pending", value: "₹" + unpaidAmt.toLocaleString("en-IN"), color: unpaidAmt > 0 ? "#b45309" : "#15803d" },
                ].map((s) => (
                  <div key={s.label} className="bg-gray-50 rounded-xl p-4 text-center">
                    <div className="text-xl font-bold" style={{ color: s.color, fontVariantNumeric: "tabular-nums" }}>{s.value}</div>
                    <div className="text-xs text-gray-500 mt-1 uppercase tracking-wide font-medium">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Work Entries */}
              <div>
                <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-3">
                  Work History ({viewWork.length} {viewWork.length === 1 ? "entry" : "entries"})
                </h3>
                {viewLoading ? (
                  <div className="text-sm text-gray-400 py-8 text-center">Loading…</div>
                ) : viewWork.length === 0 ? (
                  <div className="text-sm text-gray-400 py-8 text-center">No work entries for this client yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[560px]">
                      <thead>
                        <tr>
                          {["Date", "Occasion", "Project No.", "Details", "Amount", "Work", "Payment"].map((h) => (
                            <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-3 py-2.5 bg-gray-50">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {viewWork.map((w) => (
                          <tr key={w.id} className="border-t border-gray-100 hover:bg-gray-50">
                            <td className="px-3 py-3 text-gray-600 whitespace-nowrap text-xs">{fmtDate(w.date)}</td>
                            <td className="px-3 py-3 text-gray-700 font-medium">{w.occasion || "—"}</td>
                            <td className="px-3 py-3 text-gray-500 font-mono text-xs">{w.project_number}</td>
                            <td className="px-3 py-3 text-gray-500 text-xs max-w-[160px] truncate">{w.reason || "—"}</td>
                            <td className="px-3 py-3 text-gray-700 whitespace-nowrap font-semibold" style={{ fontVariantNumeric: "tabular-nums" }}>
                              ₹{(Number(w.price) || 0).toLocaleString("en-IN")}
                            </td>
                            <td className="px-3 py-3">
                              {w.work_status === "completed" ? (
                                <span className="inline-flex items-center bg-blue-50 text-blue-700 text-xs px-2.5 py-1 rounded-full font-medium border border-blue-200">Done</span>
                              ) : w.work_status === "cancelled" ? (
                                <span className="inline-flex items-center bg-red-50 text-red-600 text-xs px-2.5 py-1 rounded-full font-medium border border-red-200">Cancelled</span>
                              ) : (
                                <span className="inline-flex items-center bg-amber-50 text-amber-700 text-xs px-2.5 py-1 rounded-full font-medium border border-amber-200">Pending</span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              {w.payment_status === "PAID" ? (
                                <span className="inline-flex items-center bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-medium">Paid</span>
                              ) : (
                                <span className="inline-flex items-center bg-gray-100 text-gray-500 text-xs px-2.5 py-1 rounded-full font-medium border border-gray-200">Unpaid</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button onClick={() => setViewClient(null)}
                  className="border border-gray-300 text-gray-700 px-5 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel="Delete"
          danger
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
