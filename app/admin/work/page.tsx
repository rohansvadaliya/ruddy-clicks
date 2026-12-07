"use client";
import { useEffect, useState, useCallback } from "react";
import ConfirmModal from "@/components/confirm-modal";
import DatePicker from "@/components/date-picker";

type Client = { id: string; name: string; mobile?: string };
type WorkItem = {
  id: string;
  date: string;
  client_id: string;
  client_name: string;
  occasion: string;
  project_number: string;
  reason: string;
  price: number;
  payment_status: "PAID" | "UNPAID";
  work_status: "completed" | "pending" | "cancelled";
};

type FormState = {
  date: string;
  client_id: string;
  occasion: string;
  project_number: string;
  price: string;
  reason: string;
  payment_status: "PAID" | "UNPAID";
  work_status: "completed" | "pending" | "cancelled";
};

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmt(dateStr: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

const emptyForm = (): FormState => ({
  date: "",
  client_id: "",
  occasion: "Reels",
  project_number: "",
  price: "500",
  reason: "",
  payment_status: "UNPAID",
  work_status: "pending",
});

export default function WorkPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [workList, setWorkList] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [addError, setAddError] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // Filters
  const [filterClient, setFilterClient] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterMonth, setFilterMonth] = useState("");

  // Selection
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Edit modal
  const [editingWork, setEditingWork] = useState<WorkItem | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm());
  const [editError, setEditError] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  // Notes
  type WorkNote = { id: string; note: string; created_at: string };
  const [notes, setNotes] = useState<WorkNote[]>([]);
  const [noteInput, setNoteInput] = useState("");
  const [noteLoading, setNoteLoading] = useState(false);

  // Timeline
  type TimelineEvent = { id: string; event_title: string; description: string; event_date: string | null; created_at: string };
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [tlTitle, setTlTitle] = useState("");
  const [tlDesc, setTlDesc] = useState("");
  const [tlDate, setTlDate] = useState("");
  const [tlLoading, setTlLoading] = useState(false);

  // Confirm modal
  const [confirmState, setConfirmState] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);

  const fetchClients = async () => {
    try {
      const res = await fetch("/api/clients");
      const data = await res.json();
      setClients(Array.isArray(data) ? data : data.clients || []);
    } catch {
      setClients([]);
    }
  };

  const fetchWork = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ sort: "desc" });
    if (filterClient) params.set("clientId", filterClient);
    if (filterStatus) params.set("paymentStatus", filterStatus);
    if (filterMonth) {
      params.set("dateFrom", filterMonth + "-01");
      const [y, m] = filterMonth.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      params.set("dateTo", `${filterMonth}-${String(lastDay).padStart(2, "0")}`);
    }
    try {
      const res = await fetch(`/api/work?${params}`);
      const data = await res.json();
      setWorkList(Array.isArray(data) ? data : data.work || []);
    } catch {
      setWorkList([]);
    }
    setLoading(false);
  }, [filterClient, filterStatus, filterMonth]);

  useEffect(() => {
    fetchClients();
    setForm((f) => ({ ...f, date: todayStr() }));
  }, []);

  useEffect(() => {
    fetchWork();
  }, [fetchWork]);

  // Auto-generate project number when client is selected
  useEffect(() => {
    if (!form.client_id) {
      setForm((f) => ({ ...f, project_number: "" }));
      return;
    }
    fetch(`/api/work/next-project-number?clientId=${form.client_id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.projectNumber) setForm((f) => ({ ...f, project_number: d.projectNumber }));
      })
      .catch(() => {});
  }, [form.client_id]);

  // Stats from filtered list
  const totalEntries = workList.length;
  const totalAmt = workList.reduce((s, w) => s + (w.price || 0), 0);
  const paidAmt = workList.filter((w) => w.payment_status === "PAID").reduce((s, w) => s + (w.price || 0), 0);
  const unpaidAmt = workList.filter((w) => w.payment_status === "UNPAID").reduce((s, w) => s + (w.price || 0), 0);

  const handleAddWork = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");
    if (!form.client_id || !form.date || !form.project_number || !form.price) {
      setAddError("Please fill in all required fields.");
      return;
    }
    setAddLoading(true);
    try {
      const res = await fetch("/api/work", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: form.date,
          client_id: form.client_id,
          occasion: form.occasion,
          project_number: form.project_number,
          price: parseFloat(form.price) || 0,
          reason: form.reason,
          payment_status: form.payment_status,
          work_status: form.work_status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "Failed to add work entry.");
      } else {
        const newItem: WorkItem = {
          id: data.id,
          date: form.date,
          client_id: form.client_id,
          client_name: data.client_name || clients.find(c => c.id === form.client_id)?.name || "",
          occasion: form.occasion,
          project_number: form.project_number,
          reason: form.reason,
          price: parseFloat(form.price) || 0,
          payment_status: form.payment_status,
          work_status: form.work_status,
        };
        setWorkList(prev => [newItem, ...prev]);
        setForm({ ...emptyForm(), date: todayStr() });
      }
    } catch {
      setAddError("Network error. Please try again.");
    }
    setAddLoading(false);
  };

  const handleToggleStatus = async (w: WorkItem) => {
    const newStatus = w.payment_status === "PAID" ? "UNPAID" : "PAID";
    setWorkList(prev => prev.map(item => item.id === w.id ? { ...item, payment_status: newStatus } : item));
    await fetch(`/api/work/${w.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_status: newStatus }),
    });
  };

  const handleDelete = (id: string) => {
    setConfirmState({
      title: "Delete Work Entry",
      message: "This work entry will be permanently deleted. This cannot be undone.",
      onConfirm: async () => {
        setConfirmState(null);
        setWorkList(prev => prev.filter(item => item.id !== id));
        await fetch(`/api/work/${id}`, { method: "DELETE" });
      },
    });
  };

  const openEdit = (w: WorkItem) => {
    setEditingWork(w);
    setEditForm({
      date: w.date,
      client_id: w.client_id,
      occasion: w.occasion,
      project_number: w.project_number,
      price: String(w.price),
      reason: w.reason || "",
      payment_status: w.payment_status,
      work_status: w.work_status ?? "completed",
    });
    setEditError("");
    setNoteInput("");
    setTlTitle(""); setTlDesc(""); setTlDate("");
    // Fetch notes and timeline for this work entry
    fetch(`/api/work/${w.id}/notes`)
      .then((r) => r.json())
      .then((d) => setNotes(Array.isArray(d) ? d : []))
      .catch(() => setNotes([]));
    fetch(`/api/work/${w.id}/timeline`)
      .then((r) => r.json())
      .then((d) => setTimeline(Array.isArray(d) ? d : []))
      .catch(() => setTimeline([]));
  };

  const handleAddNote = async () => {
    if (!editingWork || !noteInput.trim()) return;
    setNoteLoading(true);
    try {
      const res = await fetch(`/api/work/${editingWork.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: noteInput.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotes((prev) => [...prev, data]);
        setNoteInput("");
      }
    } catch { /* ignore */ }
    setNoteLoading(false);
  };

  const handleDeleteNote = async (noteId: string) => {
    await fetch(`/api/notes/${noteId}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleAddTimeline = async () => {
    if (!editingWork || !tlTitle.trim()) return;
    setTlLoading(true);
    try {
      const res = await fetch(`/api/work/${editingWork.id}/timeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_title: tlTitle.trim(), description: tlDesc.trim(), event_date: tlDate || null }),
      });
      const data = await res.json();
      if (res.ok) {
        setTimeline((prev) => [...prev, data].sort((a, b) => {
          if (!a.event_date) return 1;
          if (!b.event_date) return -1;
          return a.event_date.localeCompare(b.event_date);
        }));
        setTlTitle(""); setTlDesc(""); setTlDate("");
      }
    } catch { /* ignore */ }
    setTlLoading(false);
  };

  const handleDeleteTimeline = async (eventId: string) => {
    await fetch(`/api/timeline/${eventId}`, { method: "DELETE" });
    setTimeline((prev) => prev.filter((e) => e.id !== eventId));
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWork) return;
    setEditError("");
    setEditLoading(true);
    try {
      const res = await fetch(`/api/work/${editingWork.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: editForm.date,
          client_id: editForm.client_id,
          occasion: editForm.occasion,
          project_number: editForm.project_number,
          price: parseFloat(editForm.price) || 0,
          reason: editForm.reason,
          payment_status: editForm.payment_status,
          work_status: editForm.work_status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Failed to update.");
      } else {
        const updated: WorkItem = {
          ...editingWork,
          date: editForm.date,
          client_id: editForm.client_id,
          client_name: clients.find(c => c.id === editForm.client_id)?.name || editingWork.client_name,
          occasion: editForm.occasion,
          project_number: editForm.project_number,
          price: parseFloat(editForm.price) || 0,
          reason: editForm.reason,
          payment_status: editForm.payment_status,
          work_status: editForm.work_status,
        };
        setWorkList(prev => prev.map(w => w.id === editingWork.id ? updated : w));
        setEditingWork(null);
      }
    } catch {
      setEditError("Network error.");
    }
    setEditLoading(false);
  };

  // Bulk actions
  const allIds = workList.map((w) => w.id);
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(allIds));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const bulkMark = async (status: "PAID" | "UNPAID") => {
    const ids = Array.from(selected);
    setWorkList(prev => prev.map(w => selected.has(w.id) ? { ...w, payment_status: status } : w));
    setSelected(new Set());
    await Promise.all(
      ids.map((id) =>
        fetch(`/api/work/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payment_status: status }),
        })
      )
    );
  };

  const inputCls = "rc-input";

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold" style={{ color: "#1a5c38" }}>Daily Work</h1>

      {/* Add Work Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-4">Add New Entry</h2>
        <form onSubmit={handleAddWork} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Date *</label>
              <DatePicker
                value={form.date}
                onChange={(v) => setForm({ ...form, date: v })}
                placeholder="Select date"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Client *</label>
              <select
                value={form.client_id}
                onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                className={inputCls}
                required
              >
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Occasion</label>
              <input
                type="text"
                value={form.occasion}
                onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                placeholder="e.g. Wedding"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Project No. *</label>
              <input
                type="text"
                value={form.project_number}
                onChange={(e) => setForm({ ...form, project_number: e.target.value })}
                placeholder={form.client_id ? "Generating…" : "Select client first"}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Price ₹ *</label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="0"
                className={inputCls}
                min="0"
                required
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Work Details / Reason</label>
              <textarea
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Describe the work done…"
                rows={2}
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Work Status</label>
                <select
                  value={form.work_status}
                  onChange={(e) => setForm({ ...form, work_status: e.target.value as "completed" | "pending" | "cancelled" })}
                  className={inputCls}
                >
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Payment Status</label>
                <select
                  value={form.payment_status}
                  onChange={(e) => setForm({ ...form, payment_status: e.target.value as "PAID" | "UNPAID" })}
                  className={inputCls}
                >
                  <option value="UNPAID">Unpaid</option>
                  <option value="PAID">Paid</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={addLoading}
                className="text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                style={{ background: "#1a5c38" }}
              >
                {addLoading ? "Adding…" : "Add Work"}
              </button>
            </div>
          </div>
          {addError && <p className="text-red-600 text-sm">{addError}</p>}
        </form>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Filter by Client</label>
            <select
              value={filterClient}
              onChange={(e) => setFilterClient(e.target.value)}
              className={inputCls}
            >
              <option value="">All clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Payment Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className={inputCls}
            >
              <option value="">All</option>
              <option value="PAID">Paid</option>
              <option value="UNPAID">Unpaid</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Month</label>
            <input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Entries", value: String(totalEntries) },
          { label: "Total", value: "₹" + totalAmt.toLocaleString("en-IN") },
          { label: "Paid", value: "₹" + paidAmt.toLocaleString("en-IN") },
          { label: "Unpaid", value: "₹" + unpaidAmt.toLocaleString("en-IN") },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="text-xl font-bold" style={{ color: "#1a5c38", fontVariantNumeric: "tabular-nums" }}>
              {s.value}
            </div>
            <div className="text-xs text-gray-500 mt-0.5 uppercase tracking-wide font-medium">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Bulk Actions */}
      {selected.size > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 flex items-center gap-3 flex-wrap">
          <span className="text-sm text-gray-600 font-medium">{selected.size} selected</span>
          <button
            onClick={() => bulkMark("PAID")}
            className="text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
            style={{ background: "#1a5c38" }}
          >
            Mark selected Paid
          </button>
          <button
            onClick={() => bulkMark("UNPAID")}
            className="border border-gray-300 text-gray-700 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-gray-50"
          >
            Mark selected Unpaid
          </button>
          <button
            onClick={() => setSelected(new Set())}
            className="text-gray-400 text-sm hover:text-gray-600"
          >
            Clear
          </button>
        </div>
      )}

      {/* Work Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        {loading ? (
          <div className="text-sm text-gray-400 py-10 text-center">Loading…</div>
        ) : workList.length === 0 ? (
          <div className="text-sm text-gray-400 py-10 text-center">No work entries found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50 w-8">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="accent-green-700"
                    />
                  </th>
                  {["Date", "Client", "Occasion", "Project No.", "Work Details", "Price", "Work", "Payment", "Actions"].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {workList.map((w) => (
                  <tr key={w.id} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(w.id)}
                        onChange={() => toggleSelect(w.id)}
                        className="accent-green-700"
                      />
                    </td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmt(w.date)}
                    </td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap" style={{ color: "#1a5c38" }}>
                      {w.client_name}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{w.occasion}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs whitespace-nowrap">{w.project_number}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[180px] truncate">{w.reason}</td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap" style={{ fontVariantNumeric: "tabular-nums" }}>
                      ₹{(w.price || 0).toLocaleString("en-IN")}
                    </td>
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
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          onClick={() => handleToggleStatus(w)}
                          className="text-xs px-2.5 py-1 rounded-lg font-medium transition-colors"
                          style={
                            w.payment_status === "PAID"
                              ? { background: "#f1f5f1", color: "#6b7280", border: "1px solid #e5e7eb" }
                              : { background: "#dcfce7", color: "#15803d", border: "1px solid #bbf7d0" }
                          }
                        >
                          {w.payment_status === "PAID" ? "Mark Unpaid" : "Mark Paid"}
                        </button>
                        <button
                          onClick={() => openEdit(w)}
                          className="border border-gray-300 text-gray-700 px-2.5 py-1 rounded-lg text-xs font-medium hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(w.id)}
                          className="bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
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

      {/* Edit Modal */}
      {editingWork && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold" style={{ color: "#1a5c38" }}>Edit Work Entry</h2>
              <button onClick={() => setEditingWork(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleEditSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Date</label>
                  <DatePicker value={editForm.date} onChange={(v) => setEditForm({ ...editForm, date: v })} placeholder="Select date" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Client</label>
                  <select value={editForm.client_id} onChange={(e) => setEditForm({ ...editForm, client_id: e.target.value })} className={inputCls}>
                    <option value="">Select client</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Occasion</label>
                  <input type="text" value={editForm.occasion} onChange={(e) => setEditForm({ ...editForm, occasion: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Project No.</label>
                  <input type="text" value={editForm.project_number} onChange={(e) => setEditForm({ ...editForm, project_number: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Price ₹</label>
                  <input type="number" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} className={inputCls} min="0" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Work Status</label>
                  <select value={editForm.work_status ?? "completed"} onChange={(e) => setEditForm({ ...editForm, work_status: e.target.value as "completed" | "pending" | "cancelled" })} className={inputCls}>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Payment</label>
                  <select value={editForm.payment_status} onChange={(e) => setEditForm({ ...editForm, payment_status: e.target.value as "PAID" | "UNPAID" })} className={inputCls}>
                    <option value="UNPAID">Unpaid</option>
                    <option value="PAID">Paid</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Work Details / Reason</label>
                <textarea value={editForm.reason} onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })} rows={3} className={inputCls} />
              </div>
              {editError && <p className="text-red-600 text-sm">{editError}</p>}
              <div className="flex gap-3 justify-end pt-1">
                <button type="button" onClick={() => setEditingWork(null)} className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ background: "#1a5c38" }}
                >
                  {editLoading ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>

            {/* Notes Section */}
            <div className="border-t border-gray-100 mt-4 pt-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Notes</h3>
              {/* Add note input */}
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddNote(); } }}
                  placeholder="Add a note…"
                  className="rc-input flex-1"
                />
                <button
                  onClick={handleAddNote}
                  disabled={noteLoading || !noteInput.trim()}
                  className="text-white px-3 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
                  style={{ background: "#1a5c38" }}
                >
                  {noteLoading ? "…" : "Add"}
                </button>
              </div>
              {/* Notes list */}
              {notes.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-3">No notes yet.</p>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto">
                  {notes.map((n) => (
                    <li key={n.id} className="flex items-start gap-2 bg-gray-50 rounded-lg px-3 py-2">
                      <span className="flex-1 text-sm text-gray-700 leading-relaxed">{n.note}</span>
                      <button
                        onClick={() => handleDeleteNote(n.id)}
                        className="text-gray-300 hover:text-red-500 transition-colors mt-0.5 flex-shrink-0 text-base leading-none"
                        title="Delete note"
                      >
                        &times;
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {/* Timeline Section */}
            <div className="border-t border-gray-100 mt-4 pt-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Timeline <span className="font-normal text-gray-400 normal-case">(visible to client)</span></h3>
              {/* Add event */}
              <div className="space-y-2 mb-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={tlTitle}
                    onChange={(e) => setTlTitle(e.target.value)}
                    placeholder="Event title e.g. Shoot Started"
                    className="rc-input flex-1"
                  />
                  <input
                    type="date"
                    value={tlDate}
                    onChange={(e) => setTlDate(e.target.value)}
                    className="rc-input w-full sm:w-36"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tlDesc}
                    onChange={(e) => setTlDesc(e.target.value)}
                    placeholder="Description (optional)"
                    className="rc-input flex-1"
                  />
                  <button
                    onClick={handleAddTimeline}
                    disabled={tlLoading || !tlTitle.trim()}
                    className="text-white px-3 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
                    style={{ background: "#1a5c38" }}
                  >
                    {tlLoading ? "…" : "Add"}
                  </button>
                </div>
              </div>
              {/* Events list */}
              {timeline.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-3">No timeline events yet.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {timeline.map((ev) => (
                    <div key={ev.id} className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-blue-800">{ev.event_title}</span>
                          {ev.event_date && (
                            <span className="text-xs text-blue-500 font-mono">{ev.event_date}</span>
                          )}
                        </div>
                        {ev.description && <p className="text-xs text-blue-600 mt-0.5">{ev.description}</p>}
                      </div>
                      <button
                        onClick={() => handleDeleteTimeline(ev.id)}
                        className="text-blue-300 hover:text-red-500 transition-colors mt-0.5 flex-shrink-0 text-base leading-none"
                        title="Delete"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
