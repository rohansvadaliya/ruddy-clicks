"use client";
import { useEffect, useState } from "react";

export default function PushProvider() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission);
    if (Notification.permission === "granted") {
      registerPush();
    }
  }, []);

  async function registerPush() {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await saveSub(existing);
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      });
      await saveSub(sub);
    } catch { /* ignore */ }
  }

  async function saveSub(sub: PushSubscription) {
    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    });
  }

  async function requestPermission() {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") await registerPush();
  }

  if (permission === "unsupported" || permission === "granted" || permission === "denied") return null;

  return (
    <div
      style={{
        position: "fixed", bottom: 20, right: 20, zIndex: 1000,
        background: "white", borderRadius: 12, padding: "14px 18px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.12)", border: "1px solid #e5e7eb",
        display: "flex", alignItems: "center", gap: 12, maxWidth: 320,
      }}
    >
      <div style={{ fontSize: 22 }}>🔔</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 13, color: "#111827" }}>Enable Notifications</div>
        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Get updates on your projects</div>
      </div>
      <button
        onClick={requestPermission}
        style={{
          background: "#1a5c38", color: "white", border: "none",
          borderRadius: 7, padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer",
        }}
      >
        Allow
      </button>
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}
