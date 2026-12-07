"use client";
import { useEffect, useState } from "react";
import { User, Phone, BadgeCheck } from "lucide-react";

interface Me {
  id: string;
  name: string;
  mobile: string;
  role: string;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function ProfilePage() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        setMe(data?.name ? data : null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: "#1a5c38" }} />
      </div>
    );
  }

  if (!me) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
        <p className="text-gray-500 text-sm">Could not load profile. Please try logging in again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold mb-5" style={{ color: "#1a5c38" }}>My Profile</h1>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sm:p-8 max-w-sm mx-auto sm:max-w-none">
        {/* Avatar */}
        <div className="flex flex-col items-center text-center mb-8">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-sm mb-4"
            style={{ background: "#1a5c38" }}
          >
            {getInitials(me.name)}
          </div>
          <h2 className="text-2xl font-bold text-gray-800">{me.name}</h2>
          <span
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full"
            style={{ background: "#e8f5ee", color: "#1a5c38" }}
          >
            <BadgeCheck size={12} />
            Ruddy Clicks Client
          </span>
        </div>

        {/* Details */}
        <div className="border-t border-gray-100 pt-6 space-y-4 max-w-sm mx-auto">
          <div className="flex items-center gap-4">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "#f0f4f0" }}
            >
              <User size={18} style={{ color: "#1a5c38" }} />
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Full Name</div>
              <div className="text-sm font-medium text-gray-800 mt-0.5">{me.name}</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "#f0f4f0" }}
            >
              <Phone size={18} style={{ color: "#1a5c38" }} />
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Mobile Number</div>
              <div className="text-sm font-medium text-gray-800 mt-0.5">{me.mobile}</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "#f0f4f0" }}
            >
              <BadgeCheck size={18} style={{ color: "#1a5c38" }} />
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Account Status</div>
              <div className="text-sm font-medium mt-0.5" style={{ color: "#1a5c38" }}>Active Client</div>
            </div>
          </div>
        </div>
      </div>

      {/* Note */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <p className="text-xs text-gray-400 text-center">
          To update your profile details, please contact Ruddy Clicks directly.
        </p>
      </div>
    </div>
  );
}
