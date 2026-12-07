"use client";
import { useEffect, useState, useRef } from "react";

type Settings = {
  business_name?: string;
  business_mobile?: string;
  email?: string;
  address?: string;
  instagram?: string;
  logo_url?: string;
  additional_details?: string;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({});
  const [loaded, setLoaded] = useState(false);

  // Business details form
  const [bizName, setBizName] = useState("");
  const [bizMobile, setBizMobile] = useState("");
  const [bizEmail, setBizEmail] = useState("");
  const [bizAddress, setBizAddress] = useState("");
  const [bizInstagram, setBizInstagram] = useState("");
  const [bizLoading, setBizLoading] = useState(false);
  const [bizMsg, setBizMsg] = useState({ type: "", text: "" });

  // Logo & payment
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoLoading, setLogoLoading] = useState(false);
  const [logoMsg, setLogoMsg] = useState({ type: "", text: "" });
  const fileRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d: Settings) => {
        setSettings(d);
        setBizName(d.business_name || "");
        setBizMobile(d.business_mobile || "");
        setBizEmail(d.email || "");
        setBizAddress(d.address || "");
        setBizInstagram(d.instagram || "");
        setAdditionalDetails(d.additional_details || "");
        setLogoUrl(d.logo_url || "");
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const handleBizSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBizLoading(true);
    setBizMsg({ type: "", text: "" });
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: bizName,
          business_mobile: bizMobile,
          email: bizEmail,
          address: bizAddress,
          instagram: bizInstagram,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setBizMsg({ type: "success", text: "Business details saved." });
    } catch {
      setBizMsg({ type: "error", text: "Failed to save. Please try again." });
    }
    setBizLoading(false);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoLoading(true);
    setLogoMsg({ type: "", text: "" });
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/settings/logo", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      const url = data.url || data.logo_url || "";
      setLogoUrl(url);
      setLogoMsg({ type: "success", text: "Logo uploaded successfully." });
    } catch {
      setLogoMsg({ type: "error", text: "Upload failed. Please try again." });
    }
    setLogoLoading(false);
  };

  const handleLogoSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogoLoading(true);
    setLogoMsg({ type: "", text: "" });
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logo_url: logoUrl, additional_details: additionalDetails }),
      });
      if (!res.ok) throw new Error("Failed");
      setLogoMsg({ type: "success", text: "Settings saved." });
    } catch {
      setLogoMsg({ type: "error", text: "Failed to save. Please try again." });
    }
    setLogoLoading(false);
  };

  const inputCls = "rc-input";

  if (!loaded) {
    return (
      <div className="text-sm text-gray-400 py-16 text-center">Loading settings…</div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-xl font-bold" style={{ color: "#1a5c38" }}>Settings</h1>

      {/* Business Details Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-base font-semibold mb-4" style={{ color: "#1a5c38" }}>Business Details</h2>
        <form onSubmit={handleBizSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Business Name</label>
              <input type="text" value={bizName} onChange={(e) => setBizName(e.target.value)} placeholder="Ruddy Clicks" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Business Mobile</label>
              <input type="tel" value={bizMobile} onChange={(e) => setBizMobile(e.target.value)} placeholder="9876543210" className={inputCls} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Email</label>
              <input type="email" value={bizEmail} onChange={(e) => setBizEmail(e.target.value)} placeholder="hello@ruddyclicks.com" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Instagram</label>
              <input type="text" value={bizInstagram} onChange={(e) => setBizInstagram(e.target.value)} placeholder="@ruddyclicks" className={inputCls} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Address</label>
            <input type="text" value={bizAddress} onChange={(e) => setBizAddress(e.target.value)} placeholder="City, State" className={inputCls} />
          </div>

          {bizMsg.text && (
            <p className={`text-sm ${bizMsg.type === "success" ? "text-green-700" : "text-red-600"}`}>{bizMsg.text}</p>
          )}

          <div className="flex justify-stretch sm:justify-end">
            <button
              type="submit"
              disabled={bizLoading}
              className="w-full sm:w-auto text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
              style={{ background: "#1a5c38" }}
            >
              {bizLoading ? "Saving…" : "Save Business Details"}
            </button>
          </div>
        </form>
      </div>

      {/* Logo & Payment Info Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-base font-semibold mb-4" style={{ color: "#1a5c38" }}>Logo & Payment Info</h2>
        <form onSubmit={handleLogoSave} className="space-y-4">
          {/* Logo upload */}
          <div>
            <label className="block text-xs text-gray-500 mb-2">Upload Logo / QR Code</label>
            <div className="flex flex-col sm:flex-row items-start gap-3">
              {logoUrl && (
                <div className="w-20 h-20 rounded-lg border border-gray-200 overflow-hidden flex-shrink-0 bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                </div>
              )}
              <div className="flex-1">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  id="logo-upload"
                />
                <label
                  htmlFor="logo-upload"
                  className="inline-block cursor-pointer border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  {logoLoading ? "Uploading…" : "Choose image"}
                </label>
                <p className="text-xs text-gray-400 mt-1.5">PNG, JPG or GIF accepted. Used in invoices.</p>
              </div>
            </div>
          </div>

          {/* Additional details */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Payment Instructions / Additional Details</label>
            <textarea
              value={additionalDetails}
              onChange={(e) => setAdditionalDetails(e.target.value)}
              rows={4}
              placeholder="e.g. Bank: HDFC | Account: 1234567890 | IFSC: HDFC0001234&#10;UPI: 9876543210@upi"
              className={inputCls}
            />
          </div>

          {logoMsg.text && (
            <p className={`text-sm ${logoMsg.type === "success" ? "text-green-700" : "text-red-600"}`}>{logoMsg.text}</p>
          )}

          <div className="flex justify-stretch sm:justify-end">
            <button
              type="submit"
              disabled={logoLoading}
              className="w-full sm:w-auto text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
              style={{ background: "#1a5c38" }}
            >
              {logoLoading ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}
