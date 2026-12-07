"use client";
import { useEffect, useRef, useState } from "react";

interface Props {
  value: string; // "YYYY-MM-DD" or ""
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseDate(val: string): { y: number; m: number; d: number } | null {
  if (!val) return null;
  const [y, m, d] = val.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m: m - 1, d };
}

function formatDisplay(val: string): string {
  const p = parseDate(val);
  if (!p) return "";
  const date = new Date(p.y, p.m, p.d);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function DatePicker({ value, onChange, placeholder = "Select date", className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(0);
  const [viewMonth, setViewMonth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  // init view to selected date or today
  useEffect(() => {
    const p = parseDate(value);
    if (p) {
      setViewYear(p.y);
      setViewMonth(p.m);
    } else {
      const now = new Date();
      setViewYear(now.getFullYear());
      setViewMonth(now.getMonth());
    }
  }, [open]); // reinit on open

  // close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const selected = parseDate(value);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDow = new Date(viewYear, viewMonth, 1).getDay();

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const selectDay = (day: number) => {
    const mm = String(viewMonth + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    onChange(`${viewYear}-${mm}-${dd}`);
    setOpen(false);
  };

  const isSelected = (day: number) =>
    selected && selected.y === viewYear && selected.m === viewMonth && selected.d === day;

  const isToday = (day: number) => {
    const now = new Date();
    return now.getFullYear() === viewYear && now.getMonth() === viewMonth && now.getDate() === day;
  };

  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div ref={ref} style={{ position: "relative", display: "block" }}>
      {/* Trigger */}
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
        {/* Calendar icon */}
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

      {/* Calendar dropdown */}
      {open && viewYear > 0 && (
        <div style={{
          position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 9999,
          background: "white", borderRadius: 12,
          border: "1px solid #e5e7eb",
          boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
          padding: 16, minWidth: 272,
        }}>
          {/* Month/year nav */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <button type="button" onClick={prevMonth} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: 6, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span style={{ fontWeight: 600, fontSize: 14, color: "#111827" }}>
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button type="button" onClick={nextMonth} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: 6, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>

          {/* Day headers */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 4 }}>
            {DAYS.map(d => (
              <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 600, color: "#6b7280", padding: "2px 0", letterSpacing: "0.05em" }}>{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
            {cells.map((day, idx) => {
              if (!day) return <div key={idx} />;
              const sel = isSelected(day);
              const tod = isToday(day);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectDay(day)}
                  style={{
                    width: "100%", aspectRatio: "1", borderRadius: 8,
                    border: sel ? "none" : tod ? "1.5px solid #1a5c38" : "none",
                    background: sel ? "#1a5c38" : "transparent",
                    color: sel ? "white" : tod ? "#1a5c38" : "#374151",
                    fontWeight: sel || tod ? 600 : 400,
                    fontSize: 13,
                    cursor: "pointer",
                    transition: "background 0.1s",
                  }}
                  onMouseEnter={e => { if (!sel) e.currentTarget.style.background = "#f3f4f6"; }}
                  onMouseLeave={e => { if (!sel) e.currentTarget.style.background = "transparent"; }}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Today button */}
          <div style={{ marginTop: 10, borderTop: "1px solid #f3f4f6", paddingTop: 10 }}>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const y = now.getFullYear();
                const mm = String(now.getMonth() + 1).padStart(2, "0");
                const dd = String(now.getDate()).padStart(2, "0");
                onChange(`${y}-${mm}-${dd}`);
                setOpen(false);
              }}
              style={{ width: "100%", padding: "6px", borderRadius: 6, border: "1px solid #e5e7eb", fontSize: 12, fontWeight: 500, color: "#1a5c38", background: "#f8faf8", cursor: "pointer" }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
