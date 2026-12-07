"use client";
import { useEffect, useState } from "react";
import { Briefcase, IndianRupee, CheckCircle2, Clock } from "lucide-react";

interface WorkEntry {
  id: string;
  date: string;
  occasion: string;
  project_number: string;
  price: number;
  payment_status: "PAID" | "UNPAID";
  work_status: "completed" | "pending" | "cancelled";
  reason: string;
}

interface Me {
  name: string;
  mobile: string;
}

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ClientDashboard() {
  const [work, setWork] = useState<WorkEntry[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/work").then((r) => r.json()),
      fetch("/api/auth/me").then((r) => r.json()),
    ]).then(([workData, meData]) => {
      setWork(Array.isArray(workData) ? workData : []);
      setMe(meData?.name ? meData : null);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const totalProjects = work.length;
  const totalAmount = work.reduce((s, w) => s + Number(w.price), 0);
  const paidAmount = work.filter((w) => w.payment_status === "PAID").reduce((s, w) => s + Number(w.price), 0);
  const unpaidAmount = totalAmount - paidAmount;

  const recent = [...work]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  const stats = [
    {
      label: "Total Projects",
      value: totalProjects,
      icon: <Briefcase size={20} className="text-green-700" />,
      display: totalProjects.toString(),
      bg: "bg-green-50",
    },
    {
      label: "Total Amount",
      value: totalAmount,
      icon: <IndianRupee size={20} className="text-blue-600" />,
      display: fmt(totalAmount),
      bg: "bg-blue-50",
    },
    {
      label: "Paid Amount",
      value: paidAmount,
      icon: <CheckCircle2 size={20} className="text-emerald-600" />,
      display: fmt(paidAmount),
      bg: "bg-emerald-50",
    },
    {
      label: "Unpaid Amount",
      value: unpaidAmount,
      icon: <Clock size={20} className="text-orange-500" />,
      display: fmt(unpaidAmount),
      bg: "bg-orange-50",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "#1a5c38" }} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold" style={{ color: "#1a5c38" }}>
          Welcome back, {me?.name ?? "Client"}
        </h1>
        <p className="text-sm text-gray-500 mt-1">Here's an overview of your work with Ruddy Clicks.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5">
            <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg mb-3 ${s.bg}`}>
              {s.icon}
            </div>
            <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">{s.label}</div>
            <div className="text-xl font-bold text-gray-800 mt-1">{s.display}</div>
          </div>
        ))}
      </div>

      {/* Recent Work */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-xl font-bold mb-5" style={{ color: "#1a5c38" }}>Recent Work</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-gray-500 py-4 text-center">No work entries found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[450px]">
              <thead>
                <tr>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Date</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Occasion</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Project No.</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Price</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Work</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 bg-gray-50">Payment</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((w) => (
                  <tr key={w.id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-700">{fmtDate(w.date)}</td>
                    <td className="px-4 py-3 text-gray-700">{w.occasion}</td>
                    <td className="px-4 py-3 text-gray-700 font-mono">{w.project_number}</td>
                    <td className="px-4 py-3 text-gray-700">{fmt(Number(w.price))}</td>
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
