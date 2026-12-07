"use client";
import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";

interface InvoiceEntry {
  id: string;
  date: string;
  occasion: string;
  project_number: string;
  price: number;
  payment_status: "PAID" | "UNPAID";
  invoice_number: string;
  client_name: string;
}

interface Settings {
  business_name: string;
  business_mobile: string;
  email: string;
  address: string;
  instagram: string;
}

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function todayStr(d?: Date) {
  return (d ?? new Date()).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function InvoicePage() {
  const [invoices, setInvoices] = useState<InvoiceEntry[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(todayStr());
    Promise.all([
      fetch("/api/invoices").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
    ]).then(([invData, settingsData]) => {
      const entries: InvoiceEntry[] = Array.isArray(invData) ? invData : [];
      setInvoices(entries);
      setSettings(settingsData);
      if (entries.length > 0) setSelected(entries[0].invoice_number);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const current = invoices.find((i) => i.invoice_number === selected) ?? null;

  async function handleDownload() {
    if (!current || !settings) return;
    setGenerating(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      const W = 210;
      const green = [26, 92, 56] as const;
      const gold = [201, 168, 71] as const;
      const darkText = [30, 30, 30] as const;

      // Header background
      doc.setFillColor(...green);
      doc.rect(0, 0, W, 42, "F");

      // Gold accent line
      doc.setFillColor(...gold);
      doc.rect(0, 42, W, 1.5, "F");

      // Brand name
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("RUDDY CLICKS", 15, 20);

      // Business details in header
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(200, 230, 210);
      const details: string[] = [];
      if (settings.business_name) details.push(settings.business_name);
      if (settings.address) details.push(settings.address);
      if (settings.business_mobile) details.push("Mob: " + settings.business_mobile);
      if (settings.email) details.push(settings.email);
      doc.text(details.join("  |  "), 15, 29);

      // "INVOICE" label on right
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.setTextColor(255, 255, 255);
      doc.text("INVOICE", W - 15, 22, { align: "right" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(200, 230, 210);
      doc.text("Priceless moments deserve professional hands.", W - 15, 29, { align: "right" });

      // Invoice meta section
      let y = 56;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...darkText);

      // Invoice number & date box
      doc.setFillColor(248, 250, 248);
      doc.roundedRect(W - 90, y - 6, 75, 24, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("INVOICE NUMBER", W - 86, y + 1);
      doc.text("DATE", W - 86, y + 10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...darkText);
      doc.setFontSize(9);
      doc.text(current.invoice_number, W - 55, y + 1);
      doc.text(today || todayStr(), W - 55, y + 10);

      // Bill to
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("BILLED TO", 15, y + 1);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...darkText);
      doc.text(current.client_name, 15, y + 10);

      y = 92;

      // Divider
      doc.setDrawColor(220, 220, 220);
      doc.line(15, y, W - 15, y);
      y += 8;

      // Table header
      doc.setFillColor(...green);
      doc.rect(15, y, W - 30, 10, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      const cols = [15, 55, 100, 145, 165];
      doc.text("DATE", cols[0] + 2, y + 7);
      doc.text("OCCASION", cols[1] + 2, y + 7);
      doc.text("PROJECT NO.", cols[2] + 2, y + 7);
      doc.text("AMOUNT", cols[3] + 2, y + 7);
      doc.text("STATUS", cols[4] + 2, y + 7);
      y += 10;

      // Table row
      doc.setFillColor(252, 254, 252);
      doc.rect(15, y, W - 30, 12, "F");
      doc.setTextColor(...darkText);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(fmtDate(current.date), cols[0] + 2, y + 8);
      doc.text(current.occasion, cols[1] + 2, y + 8);
      doc.text(current.project_number, cols[2] + 2, y + 8);
      doc.text(fmt(Number(current.price)), cols[3] + 2, y + 8);

      // Status badge
      if (current.payment_status === "PAID") {
        doc.setFillColor(220, 252, 231);
        doc.roundedRect(cols[4] + 2, y + 2, 22, 8, 2, 2, "F");
        doc.setTextColor(21, 128, 61);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text("PAID", cols[4] + 7, y + 7.5);
      } else {
        doc.setFillColor(240, 240, 240);
        doc.roundedRect(cols[4] + 2, y + 2, 24, 8, 2, 2, "F");
        doc.setTextColor(100, 100, 100);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text("UNPAID", cols[4] + 4, y + 7.5);
      }
      y += 12;

      // Table bottom border
      doc.setDrawColor(220, 220, 220);
      doc.line(15, y, W - 30, y);
      y += 10;

      // Totals block
      const price = Number(current.price);
      const paid = current.payment_status === "PAID" ? price : 0;
      const unpaid = price - paid;

      const totalsX = W - 90;
      doc.setFillColor(248, 250, 248);
      doc.roundedRect(totalsX, y, 75, 42, 3, 3, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(80, 80, 80);
      doc.text("Sub-total", totalsX + 5, y + 10);
      doc.text("Paid", totalsX + 5, y + 20);
      doc.text("Balance Due", totalsX + 5, y + 30);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(...darkText);
      doc.text(fmt(price), totalsX + 70, y + 10, { align: "right" });
      doc.setTextColor(21, 128, 61);
      doc.text(fmt(paid), totalsX + 70, y + 20, { align: "right" });

      if (unpaid > 0) {
        doc.setTextColor(185, 28, 28);
      } else {
        doc.setTextColor(21, 128, 61);
      }
      doc.setFontSize(10);
      doc.text(fmt(unpaid), totalsX + 70, y + 32, { align: "right" });

      // Total label underline
      doc.setDrawColor(200, 200, 200);
      doc.line(totalsX + 5, y + 35, totalsX + 70, y + 35);

      // Footer
      y = 272;
      doc.setDrawColor(220, 220, 220);
      doc.line(15, y, W - 15, y);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text("Thank you for choosing Ruddy Clicks. We appreciate your trust.", W / 2, y + 7, { align: "center" });
      if (settings.instagram) {
        doc.text("Instagram: " + settings.instagram, W / 2, y + 13, { align: "center" });
      }

      doc.save("Invoice_" + current.invoice_number + ".pdf");
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Could not generate PDF. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "#1a5c38" }} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold mb-5" style={{ color: "#1a5c38" }}>Invoice</h1>

      {/* Project selector */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Select Project</label>
        {invoices.length === 0 ? (
          <p className="text-sm text-gray-500">No invoices available.</p>
        ) : (
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full outline-none focus:ring-2 focus:ring-green-500 bg-white"
          >
            {invoices.map((inv) => (
              <option key={inv.id} value={inv.invoice_number}>
                {inv.invoice_number} — {inv.occasion} ({fmtDate(inv.date)})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Invoice preview */}
      {current && settings && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Green header */}
          <div style={{ background: "#1a5c38" }} className="px-4 sm:px-8 pt-5 sm:pt-7 pb-4 sm:pb-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div className="text-white text-2xl font-bold tracking-tight">RUDDY CLICKS</div>
                <div className="text-green-200 text-xs mt-1 italic">Priceless moments deserve professional hands.</div>
                {settings.business_name && (
                  <div className="text-green-200 text-xs mt-2">{settings.business_name}</div>
                )}
                <div className="text-green-200 text-xs mt-0.5 space-y-0.5">
                  {settings.address && <div>{settings.address}</div>}
                  {settings.business_mobile && <div>Mob: {settings.business_mobile}</div>}
                  {settings.email && <div>{settings.email}</div>}
                </div>
              </div>
              <div className="sm:text-right">
                <div className="text-white text-3xl font-bold tracking-wider">INVOICE</div>
                <div className="text-green-200 text-xs mt-2">
                  <span className="font-semibold">No:</span> {current.invoice_number}
                </div>
                <div className="text-green-200 text-xs mt-0.5">
                  <span className="font-semibold">Date:</span> {today}
                </div>
              </div>
            </div>
          </div>
          <div style={{ height: "3px", background: "#c9a847" }} />

          <div className="p-4 sm:p-8 space-y-6">
            {/* Client */}
            <div>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Billed To</div>
              <div className="text-lg font-bold text-gray-800">{current.client_name}</div>
            </div>

            {/* Project details table */}
            <div>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Project Details</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[380px]">
                  <thead>
                    <tr>
                      <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Date</th>
                      <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Occasion</th>
                      <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Project No.</th>
                      <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-gray-100">
                      <td className="px-4 py-3 text-gray-700">{fmtDate(current.date)}</td>
                      <td className="px-4 py-3 text-gray-700">{current.occasion}</td>
                      <td className="px-4 py-3 text-gray-700 font-mono">{current.project_number}</td>
                      <td className="px-4 py-3 text-gray-700 font-semibold">{fmt(Number(current.price))}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-full max-w-xs space-y-2">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Sub-total</span>
                  <span>{fmt(Number(current.price))}</span>
                </div>
                <div className="flex justify-between text-sm text-green-700">
                  <span>Paid</span>
                  <span>{current.payment_status === "PAID" ? fmt(Number(current.price)) : fmt(0)}</span>
                </div>
                <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-base">
                  <span>Balance Due</span>
                  <span style={{ color: current.payment_status === "PAID" ? "#15803d" : "#b91c1c" }}>
                    {current.payment_status === "PAID" ? fmt(0) : fmt(Number(current.price))}
                  </span>
                </div>
              </div>
            </div>

            {/* Status badge */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Payment Status:</span>
              {current.payment_status === "PAID" ? (
                <span className="inline-flex items-center bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-medium">PAID</span>
              ) : (
                <span className="inline-flex items-center bg-gray-100 text-gray-500 text-xs px-2.5 py-1 rounded-full font-medium border border-gray-200">UNPAID</span>
              )}
            </div>

            {/* Download button */}
            <div className="pt-2 border-t border-gray-100 flex justify-center sm:justify-start">
              <button
                onClick={handleDownload}
                disabled={generating}
                style={{ background: "#1a5c38" }}
                className="inline-flex items-center justify-center gap-2 text-white px-5 py-2.5 rounded-lg text-sm font-medium disabled:opacity-60 hover:opacity-90 transition-opacity w-full sm:w-auto"
              >
                {generating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Generating PDF…
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    Download PDF
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {invoices.length === 0 && !loading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
          <FileText size={36} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 text-sm">No invoices have been generated for your account yet.</p>
        </div>
      )}
    </div>
  );
}
