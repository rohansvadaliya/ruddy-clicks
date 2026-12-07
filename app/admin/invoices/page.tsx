"use client";
import { useEffect, useState } from "react";

type Client = { id: string; name: string; mobile?: string };
type InvoiceItem = {
  id: string;
  invoice_number: string;
  client_name: string;
  project_number: string;
  created_at: string;
  total_amount: number;
  paid_amount: number;
  unpaid_amount: number;
  payment_status: string;
};
type InvoiceDetail = {
  invoice_number: string;
  client_name: string;
  client_mobile?: string;
  project_number: string;
  date: string;
  occasion?: string;
  items: Array<{
    occasion: string;
    project_number: string;
    date: string;
    price: number;
  }>;
  total_amount: number;
  paid_amount: number;
  unpaid_amount: number;
  payment_status: string;
  business_name?: string;
  business_mobile?: string;
  email?: string;
  address?: string;
  instagram?: string;
  additional_details?: string;
  logo_url?: string;
};

type Settings = {
  business_name?: string;
  business_mobile?: string;
  email?: string;
  address?: string;
  instagram?: string;
  additional_details?: string;
  logo_url?: string;
};

function fmt(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtDate(dateStr?: string) {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function InvoicesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [settings, setSettings] = useState<Settings>({});

  const [genClientId, setGenClientId] = useState("");
  const [genProjectNo, setGenProjectNo] = useState(""); // kept for compat
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [clientProjects, setClientProjects] = useState<{ id: string; project_number: string; occasion: string; date: string; payment_status: string }[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState("");

  const [previewInvoice, setPreviewInvoice] = useState<InvoiceDetail | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    fetch("/api/clients").then((r) => r.json()).then((d) => setClients(Array.isArray(d) ? d : d.clients || [])).catch(() => {});
    fetch("/api/invoices").then((r) => r.json()).then((d) => setInvoices(Array.isArray(d) ? d : d.invoices || [])).catch(() => {});
    fetch("/api/settings").then((r) => r.json()).then((d) => setSettings(d || {})).catch(() => {});
  }, []);

  // Load client projects when client selected
  useEffect(() => {
    if (!genClientId) { setClientProjects([]); setSelectedProjects(new Set()); return; }
    setProjectsLoading(true);
    setSelectedProjects(new Set());
    fetch(`/api/work?clientId=${genClientId}&sort=desc`)
      .then(r => r.json())
      .then(d => {
        const list = Array.isArray(d) ? d : [];
        setClientProjects(list.map((w: { id: string; project_number: string; occasion: string; date: string; payment_status: string }) => ({
          id: w.id, project_number: w.project_number, occasion: w.occasion, date: w.date, payment_status: w.payment_status,
        })));
      })
      .catch(() => setClientProjects([]))
      .finally(() => setProjectsLoading(false));
  }, [genClientId]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError("");
    if (!genClientId || selectedProjects.size === 0) {
      setGenError("Please select a client and at least one project.");
      return;
    }
    setGenLoading(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: genClientId, projectNumbers: Array.from(selectedProjects) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(data.error || "Failed to generate invoice.");
      } else {
        // data could be invoice detail or just an id; handle both
        const detail: InvoiceDetail = {
          invoice_number: data.invoice_number || data.id || "INV-" + Date.now(),
          client_name: data.client_name || clients.find((c) => c.id === genClientId)?.name || "",
          client_mobile: data.client_mobile || clients.find((c) => c.id === genClientId)?.mobile || "",
          project_number: data.project_number || genProjectNo,
          date: data.created_at || data.date || new Date().toISOString(),
          occasion: data.occasion || "",
          items: data.items || (data.work ? data.work : []),
          total_amount: data.total_amount || data.total || 0,
          paid_amount: data.paid_amount || data.paid || 0,
          unpaid_amount: data.unpaid_amount || data.unpaid || 0,
          payment_status: data.payment_status || "UNPAID",
          business_name: settings.business_name || "Ruddy Clicks",
          business_mobile: settings.business_mobile || "",
          email: settings.email || "",
          address: settings.address || "",
          instagram: settings.instagram || "",
          additional_details: settings.additional_details || "",
          logo_url: settings.logo_url || "",
        };
        setPreviewInvoice(detail);
        // Refresh invoice list
        fetch("/api/invoices").then((r) => r.json()).then((d) => setInvoices(Array.isArray(d) ? d : d.invoices || [])).catch(() => {});
      }
    } catch {
      setGenError("Network error. Please try again.");
    }
    setGenLoading(false);
  };

  const handleDownloadPDF = async () => {
    if (!previewInvoice) return;
    setPdfLoading(true);
    try {
      // Dynamic import to avoid SSR issues
      const jsPDFModule = await import("jspdf");
      const jsPDF = jsPDFModule.default;
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      const pageW = 210;
      const margin = 18;
      const contentW = pageW - margin * 2;

      // --- Green header ---
      doc.setFillColor(26, 92, 56);
      doc.rect(0, 0, pageW, 42, "F");

      // Business name
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text(previewInvoice.business_name || "Ruddy Clicks", margin, 18);

      // Tagline
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(200, 230, 210);
      doc.text("Priceless moments deserve professional hands.", margin, 25);

      // Right side: contact
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(200, 230, 210);
      const contactLines: string[] = [];
      if (previewInvoice.business_mobile) contactLines.push(previewInvoice.business_mobile);
      if (previewInvoice.email) contactLines.push(previewInvoice.email);
      if (previewInvoice.instagram) contactLines.push(previewInvoice.instagram);
      contactLines.forEach((line, i) => {
        doc.text(line, pageW - margin, 14 + i * 5, { align: "right" });
      });

      // Gold rule
      doc.setDrawColor(201, 168, 71);
      doc.setLineWidth(0.8);
      doc.line(0, 42, pageW, 42);

      // --- Invoice meta ---
      let y = 54;
      doc.setTextColor(26, 92, 56);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("INVOICE", margin, y);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      y += 7;
      doc.text(`Invoice #: ${previewInvoice.invoice_number}`, margin, y);
      doc.text(`Date: ${fmt(previewInvoice.date)}`, pageW - margin, y, { align: "right" });

      // --- Client info box ---
      y += 10;
      doc.setFillColor(244, 246, 244);
      doc.roundedRect(margin, y, contentW, 24, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("BILL TO", margin + 4, y + 7);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      doc.text(previewInvoice.client_name, margin + 4, y + 14);
      if (previewInvoice.client_mobile) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.text(previewInvoice.client_mobile, margin + 4, y + 20);
      }

      // Project info on right
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("PROJECT NO.", pageW - margin - 50, y + 7);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(26, 92, 56);
      doc.text(previewInvoice.project_number, pageW - margin - 50, y + 14);

      // --- Items table ---
      y += 32;

      // Header row
      doc.setFillColor(26, 92, 56);
      doc.rect(margin, y, contentW, 8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      const cols = [margin + 2, margin + 48, margin + 100, contentW + margin - 20];
      doc.text("OCCASION", cols[0], y + 5.5);
      doc.text("PROJECT NO.", cols[1], y + 5.5);
      doc.text("DATE", cols[2], y + 5.5);
      doc.text("AMOUNT", cols[3], y + 5.5, { align: "right" });

      y += 8;
      const items = Array.isArray(previewInvoice.items) ? previewInvoice.items : [];
      items.forEach((item, idx) => {
        const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 248];
        doc.setFillColor(bg[0], bg[1], bg[2]);
        doc.rect(margin, y, contentW, 8, "F");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(50, 50, 50);
        doc.text(item.occasion || "—", cols[0], y + 5.5);
        doc.text(item.project_number || "—", cols[1], y + 5.5);
        doc.text(fmtDate(item.date), cols[2], y + 5.5);
        doc.setFont("helvetica", "bold");
        doc.text("₹" + (item.price || 0).toLocaleString("en-IN"), cols[3], y + 5.5, { align: "right" });
        y += 8;
      });

      // If no items, show at least the project
      if (items.length === 0) {
        doc.setFillColor(255, 255, 255);
        doc.rect(margin, y, contentW, 8, "F");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(50, 50, 50);
        doc.text(previewInvoice.occasion || "—", cols[0], y + 5.5);
        doc.text(previewInvoice.project_number, cols[1], y + 5.5);
        doc.text(fmt(previewInvoice.date), cols[2], y + 5.5);
        doc.setFont("helvetica", "bold");
        doc.text("₹" + (previewInvoice.total_amount || 0).toLocaleString("en-IN"), cols[3], y + 5.5, { align: "right" });
        y += 8;
      }

      // --- Totals ---
      y += 4;
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.3);
      doc.line(margin + contentW / 2, y, margin + contentW, y);
      y += 4;

      const totals = [
        { label: "Total", val: previewInvoice.total_amount || 0, bold: false },
        { label: "Paid", val: previewInvoice.paid_amount || 0, bold: false },
        { label: "Balance Due", val: previewInvoice.unpaid_amount || 0, bold: true },
      ];
      totals.forEach(({ label, val, bold }) => {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(bold ? 10 : 9);
        doc.setTextColor(bold ? 26 : 80, bold ? 92 : 80, bold ? 56 : 80);
        doc.text(label, margin + contentW - 50, y);
        doc.text("₹" + val.toLocaleString("en-IN"), margin + contentW, y, { align: "right" });
        y += 7;
      });

      // Status badge area
      y += 4;
      const statusColor: [number, number, number] =
        previewInvoice.payment_status === "PAID" ? [22, 163, 74] : [180, 83, 9];
      doc.setFillColor(...statusColor);
      doc.roundedRect(margin, y, 32, 8, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text(previewInvoice.payment_status, margin + 16, y + 5.5, { align: "center" });

      // Additional details
      if (previewInvoice.additional_details) {
        y += 16;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(120, 120, 120);
        const lines = doc.splitTextToSize(previewInvoice.additional_details, contentW);
        doc.text(lines, margin, y);
        y += lines.length * 5;
      }

      // --- Footer ---
      const footerY = 282;
      doc.setFillColor(26, 92, 56);
      doc.rect(0, footerY, pageW, 15, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(200, 230, 210);
      const footerParts: string[] = [previewInvoice.business_name || "Ruddy Clicks"];
      if (previewInvoice.business_mobile) footerParts.push(previewInvoice.business_mobile);
      if (previewInvoice.email) footerParts.push(previewInvoice.email);
      if (previewInvoice.address) footerParts.push(previewInvoice.address);
      doc.text(footerParts.join("   |   "), pageW / 2, footerY + 9, { align: "center" });

      doc.save(`Invoice-${previewInvoice.invoice_number}.pdf`);
    } catch (err) {
      console.error("PDF generation error:", err);
    }
    setPdfLoading(false);
  };

  const inputCls = "rc-input";

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold" style={{ color: "#1a5c38" }}>Invoices</h1>

      {/* Generator Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-4">Generate Invoice</h2>
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Client</label>
            <select value={genClientId} onChange={(e) => setGenClientId(e.target.value)} className={inputCls}>
              <option value="">Select a client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {genClientId && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs text-gray-500">Select Projects to Include</label>
                {clientProjects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedProjects.size === clientProjects.length) {
                        setSelectedProjects(new Set());
                      } else {
                        setSelectedProjects(new Set(clientProjects.map(p => p.project_number)));
                      }
                    }}
                    className="text-xs font-medium"
                    style={{ color: "#1a5c38" }}
                  >
                    {selectedProjects.size === clientProjects.length ? "Deselect all" : "Select all"}
                  </button>
                )}
              </div>

              {projectsLoading ? (
                <div className="text-sm text-gray-400 py-4 text-center">Loading projects…</div>
              ) : clientProjects.length === 0 ? (
                <div className="text-sm text-gray-400 py-4 text-center">No work entries found for this client.</div>
              ) : (
                <div className="border border-gray-200 rounded-lg overflow-hidden max-h-56 overflow-y-auto">
                  {clientProjects.map((p, idx) => {
                    const checked = selectedProjects.has(p.project_number);
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${idx > 0 ? "border-t border-gray-100" : ""} ${checked ? "bg-green-50" : "hover:bg-gray-50"}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = new Set(selectedProjects);
                            if (next.has(p.project_number)) next.delete(p.project_number);
                            else next.add(p.project_number);
                            setSelectedProjects(next);
                          }}
                          className="accent-green-700 w-4 h-4 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm" style={{ color: checked ? "#1a5c38" : "#374151" }}>{p.project_number}</span>
                            {p.occasion && <span className="text-gray-500 text-sm">{p.occasion}</span>}
                            <span className="text-gray-400 text-xs">{fmtDate(p.date)}</span>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.payment_status === "PAID" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500 border border-gray-200"}`}>
                          {p.payment_status}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {selectedProjects.size > 0 && (
                <p className="text-xs mt-1.5" style={{ color: "#1a5c38" }}>
                  {selectedProjects.size} project{selectedProjects.size !== 1 ? "s" : ""} selected
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={genLoading || !genClientId || selectedProjects.size === 0}
            className="w-full sm:w-auto text-white px-5 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60 whitespace-nowrap"
            style={{ background: "#1a5c38" }}
          >
            {genLoading ? "Generating…" : `Generate Invoice${selectedProjects.size > 1 ? ` (${selectedProjects.size} projects)` : ""}`}
          </button>
        </form>
        {genError && <p className="text-red-600 text-sm mt-3">{genError}</p>}
      </div>

      {/* Invoice Preview Modal */}
      {previewInvoice && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div
              className="rounded-t-xl p-6"
              style={{ background: "#1a5c38" }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-white text-xl font-bold">{previewInvoice.business_name || "Ruddy Clicks"}</div>
                  <div className="text-green-200 text-xs italic mt-0.5">Priceless moments deserve professional hands.</div>
                </div>
                <button onClick={() => setPreviewInvoice(null)} className="text-green-200 hover:text-white text-2xl leading-none">&times;</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-green-200">
                {previewInvoice.business_mobile && <span>{previewInvoice.business_mobile}</span>}
                {previewInvoice.email && <span>{previewInvoice.email}</span>}
                {previewInvoice.instagram && <span>{previewInvoice.instagram}</span>}
              </div>
            </div>
            {/* Gold line */}
            <div style={{ height: "3px", background: "#c9a847" }} />

            <div className="p-6 space-y-5">
              {/* Invoice meta */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Invoice</div>
                  <div className="text-lg font-bold" style={{ color: "#1a5c38" }}>{previewInvoice.invoice_number}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gray-500">Date</div>
                  <div className="text-sm font-medium text-gray-700">{fmt(previewInvoice.date)}</div>
                </div>
              </div>

              {/* Client + Project */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Bill To</div>
                  <div className="font-semibold text-gray-800">{previewInvoice.client_name}</div>
                  {previewInvoice.client_mobile && <div className="text-sm text-gray-500 mt-0.5">{previewInvoice.client_mobile}</div>}
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Project No.</div>
                  <div className="font-semibold" style={{ color: "#1a5c38" }}>{previewInvoice.project_number}</div>
                </div>
              </div>

              {/* Items table */}
              {Array.isArray(previewInvoice.items) && previewInvoice.items.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        {["Occasion", "Project No.", "Date", "Amount"].map((h) => (
                          <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-3 py-2 bg-gray-50">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewInvoice.items.map((item, idx) => (
                        <tr key={idx} className="border-t border-gray-100">
                          <td className="px-3 py-2 text-gray-700">{item.occasion || "—"}</td>
                          <td className="px-3 py-2 text-gray-500 font-mono text-xs">{item.project_number}</td>
                          <td className="px-3 py-2 text-gray-500 text-xs">{fmtDate(item.date)}</td>
                          <td className="px-3 py-2 font-semibold text-gray-700" style={{ fontVariantNumeric: "tabular-nums" }}>
                            ₹{(item.price || 0).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Totals */}
              <div className="border-t border-gray-100 pt-4 space-y-2 max-w-xs ml-auto">
                {[
                  { label: "Total", val: previewInvoice.total_amount || 0 },
                  { label: "Paid", val: previewInvoice.paid_amount || 0 },
                ].map(({ label, val }) => (
                  <div key={label} className="flex justify-between text-sm text-gray-600">
                    <span>{label}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>₹{val.toLocaleString("en-IN")}</span>
                  </div>
                ))}
                <div className="flex justify-between text-base font-bold border-t border-gray-200 pt-2" style={{ color: "#1a5c38" }}>
                  <span>Balance Due</span>
                  <span style={{ fontVariantNumeric: "tabular-nums" }}>₹{(previewInvoice.unpaid_amount || 0).toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-3">
                {previewInvoice.payment_status === "PAID" ? (
                  <span className="inline-flex items-center bg-green-100 text-green-700 text-xs px-3 py-1.5 rounded-full font-medium">PAID</span>
                ) : (
                  <span className="inline-flex items-center bg-amber-50 text-amber-700 text-xs px-3 py-1.5 rounded-full font-medium border border-amber-200">UNPAID</span>
                )}
              </div>

              {/* Additional details */}
              {previewInvoice.additional_details && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Payment Info</div>
                  <div className="text-sm text-gray-600 whitespace-pre-wrap">{previewInvoice.additional_details}</div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end pt-2">
                <button
                  onClick={() => setPreviewInvoice(null)}
                  className="w-full sm:w-auto border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  onClick={handleDownloadPDF}
                  disabled={pdfLoading}
                  className="w-full sm:w-auto text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ background: "#1a5c38" }}
                >
                  {pdfLoading ? "Generating PDF…" : "Download PDF"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Past Invoices */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-4">Past Invoices</h2>
        {invoices.length === 0 ? (
          <div className="text-sm text-gray-400 py-8 text-center">No invoices generated yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[500px]">
              <thead>
                <tr>
                  {["Invoice #", "Client", "Project No.", "Date", "Total", "Status"].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: "#1a5c38" }}>{inv.invoice_number}</td>
                    <td className="px-4 py-3 font-medium text-gray-700">{inv.client_name}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{inv.project_number}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{fmt(inv.created_at)}</td>
                    <td className="px-4 py-3 text-gray-700" style={{ fontVariantNumeric: "tabular-nums" }}>
                      ₹{(inv.total_amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      {inv.payment_status === "PAID" ? (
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
    </div>
  );
}
