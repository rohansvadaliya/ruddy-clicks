"use client";
import { useEffect, useRef, useState } from "react";

interface Props {
  value: string; // "YYYY-MM" or ""
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDisplay(val: string): string {
  if (!val) return "";
  const [y, m] = val.split("-").map(Number);
  if (!y || !m) return "";
  return `${MONTHS_SHORT[m - 1]} ${y}`;
}

export default function MonthPicker({ value, onChange, placeholder = "Select month", className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(0);
  const [nowYear, setNowYear] = useState(0);
  const [nowMonth, setNowMonth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = new Date();
    setNowYear(d.getFullYear());
    setNowMonth(d.getMonth());
  }, []);

  useEffect(() => {
    if (value) {
      setViewYear(parseInt(value.split("-")[0]));
    } else if (nowYear > 0) {
      setViewYear(nowYear);
    }
  }, [open, nowYear, value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const selectedYear = value ? parseInt(value.split("-")[0]) : null;
  const selectedMonth = value ? parseInt(value.split("-")[1]) - 1 : null;
  const thisYear = nowYear;
  const thisMonth = nowMonth;

  const selectMonth = (mIdx: number) => {
    const mm = String(mIdx + 1).padStart(2, "0");
    onChange(`${viewYear}-${mm}`);
    setOpen(false);
  };

  return (
    <div ref={ref} style={{ position: "relative", display: "block" }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={className}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          width: "100%", textAlign: "left",
          background: "white",
          border: "1px solid #d1d5db",
          borderRadius: 8,
          padding: "8px 10px",
          fontSize: 14,
          color: value ? "#1a1a1a" : "#9ca3af",
          transition: "border-color 0.15s, box-shadow 0.15s",
          outline: "none",
        }}
        onFocus={e => { (e.currentTarget.style.borderColor = "#1a5c38"); (e.currentTarget.style.boxShadow = "0 0 0 3px rgba(26,92,56,0.12)"); }}
        onBlur={e => { (e.currentTarget.style.borderColor = "#d1d5db"); (e.currentTarget.style.boxShadow = "none"); }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={value ? "#1a5c38" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <span style={{ flex: 1 }}>{value ? formatDisplay(value) : placeholder}</span>
        {value && (
          <span
            onClick={e => { e.stopPropagation(); onChange(""); }}
            style={{ color: "#9ca3af", fontSize: 16, lineHeight: 1, padding: "0 2px" }}
            title="Clear"
          >×</span>
        )}
      </button>

      {open && viewYear > 0 && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 9999,
          background: "white", borderRadius: 12,
          border: "1px solid #e5e7eb",
          boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
          padding: 16, minWidth: 240,
        }}>
          {/* Year nav */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <button type="button" onClick={() => setViewYear(y => y - 1)} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: 6, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>{viewYear}</span>
            <button type="button" onClick={() => setViewYear(y => y + 1)} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: 6, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>

          {/* Month grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4 }}>
            {MONTHS_SHORT.map((m, idx) => {
              const isSel = selectedYear === viewYear && selectedMonth === idx;
              const isNow = viewYear === thisYear && idx === thisMonth;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => selectMonth(idx)}
                  style={{
                    padding: "7px 4px",
                    borderRadius: 8,
                    border: isSel ? "none" : isNow ? "1.5px solid #1a5c38" : "none",
                    background: isSel ? "#1a5c38" : "transparent",
                    color: isSel ? "white" : isNow ? "#1a5c38" : "#374151",
                    fontWeight: isSel || isNow ? 600 : 400,
                    fontSize: 13,
                    cursor: "pointer",
                    transition: "background 0.1s",
                  }}
                  onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = "#f3f4f6"; }}
                  onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = "transparent"; }}
                >
                  {m}
                </button>
              );
            })}
          </div>

          {/* This month shortcut */}
          {nowYear > 0 && (
            <div style={{ marginTop: 10, borderTop: "1px solid #f3f4f6", paddingTop: 10 }}>
              <button
                type="button"
                onClick={() => {
                  const mm = String(nowMonth + 1).padStart(2, "0");
                  onChange(`${nowYear}-${mm}`);
                  setOpen(false);
                }}
                style={{ width: "100%", padding: "6px", borderRadius: 6, border: "1px solid #e5e7eb", fontSize: 12, fontWeight: 500, color: "#1a5c38", background: "#f8faf8", cursor: "pointer" }}
              >
                This month
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
