"use client";
import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";

interface WorkEntry {
  id: string;
  price: number;
  payment_status: "PAID" | "UNPAID";
}

interface Settings {
  logo_url: string;
  additional_details: string;
}

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PaymentPage() {
  const [work, setWork] = useState<WorkEntry[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/work").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
    ]).then(([workData, settingsData]) => {
      setWork(Array.isArray(workData) ? workData : []);
      setSettings(settingsData ?? null);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const unpaidAmount = work
    .filter((w) => w.payment_status === "UNPAID")
    .reduce((s, w) => s + Number(w.price), 0);

  const hasPaymentDetails =
    settings && (settings.logo_url || settings.additional_details);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "#1a5c38" }} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold mb-5" style={{ color: "#1a5c38" }}>Payment Information</h1>

      {/* Amount Due card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
          <div className="flex-shrink-0 mt-0.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: unpaidAmount > 0 ? "#fef2f2" : "#f0fdf4" }}
            >
              <AlertCircle
                size={24}
                style={{ color: unpaidAmount > 0 ? "#b91c1c" : "#15803d" }}
              />
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
              {unpaidAmount > 0 ? "Outstanding Balance" : "Account Status"}
            </div>
            {unpaidAmount > 0 ? (
              <>
                <div className="text-sm text-gray-600 mb-1">Amount Due</div>
                <div
                  className="text-3xl sm:text-4xl font-bold"
                  style={{ color: "#b91c1c" }}
                >
                  {fmt(unpaidAmount)}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Please complete your payment at the earliest convenience. Refer to the payment instructions below.
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold" style={{ color: "#15803d" }}>
                  All Paid Up!
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  You have no outstanding balance. Thank you!
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Payment Instructions card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
        <h2 className="text-xl font-bold mb-5" style={{ color: "#1a5c38" }}>Payment Instructions</h2>

        {hasPaymentDetails ? (
          <div className="space-y-5">
            {settings?.logo_url && (
              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.logo_url}
                  alt="Payment QR / Logo"
                  className="max-w-full sm:max-w-xs w-full rounded-xl border border-gray-100 shadow-sm object-contain mx-auto"
                  style={{ maxHeight: "320px" }}
                />
              </div>
            )}
            {settings?.additional_details && (
              <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap border-t border-gray-100 pt-4 px-1 sm:px-0">
                {settings.additional_details}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3"
              style={{ background: "#f0f4f0" }}
            >
              <AlertCircle size={24} className="text-gray-400" />
            </div>
            <p className="text-sm text-gray-500">Payment details will appear here</p>
            <p className="text-xs text-gray-400 mt-1">
              Please contact Ruddy Clicks for payment instructions.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
