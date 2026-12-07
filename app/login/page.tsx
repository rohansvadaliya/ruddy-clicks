"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createSupabaseBrowser } from "@/lib/supabase-browser";

const ERROR_MESSAGES: Record<string, string> = {
  not_registered: "No account linked to this Google email. Please contact Ruddy Clicks.",
  google_failed: "Google sign-in failed. Please try again.",
  no_code: "Sign-in was cancelled. Please try again.",
};

function LoginForm() {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();

  useEffect(() => {
    setMounted(true);
    const err = searchParams.get("error");
    if (err) setError(ERROR_MESSAGES[err] ?? "Sign-in failed. Please try again.");
  }, [searchParams]);

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    setError("");
    try {
      const supabase = createSupabaseBrowser();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) setError("Google sign-in failed. Please try again.");
    } catch {
      setError("Google sign-in failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg, #0f3d22 0%, #1a5c38 50%, #236b44 100%)" }}
    >
      {/* Animated background circles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute rounded-full opacity-10"
          style={{
            width: 300,
            height: 300,
            background: "#c9a847",
            top: "-80px",
            right: "-60px",
            animation: "float 8s ease-in-out infinite",
          }}
        />
        <div
          className="absolute rounded-full opacity-10"
          style={{
            width: 200,
            height: 200,
            background: "#c9a847",
            bottom: "-40px",
            left: "-40px",
            animation: "float 10s ease-in-out infinite reverse",
          }}
        />
        <div
          className="absolute rounded-full opacity-5"
          style={{
            width: 150,
            height: 150,
            background: "#fff",
            top: "40%",
            left: "5%",
            animation: "float 12s ease-in-out infinite",
          }}
        />
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-20px) scale(1.05); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fade-up {
          animation: fadeUp 0.6s ease both;
        }
        .fade-up-delay {
          animation: fadeUp 0.6s ease 0.15s both;
        }
        .fade-up-delay2 {
          animation: fadeUp 0.6s ease 0.3s both;
        }
      `}</style>

      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl shadow-2xl bg-white relative"
        style={{ opacity: mounted ? 1 : 0, transition: "opacity 0.3s ease" }}
      >
        {/* Brand Header */}
        <div style={{ background: "#1a5c38" }}>
          <div className="px-8 pt-8 pb-6 text-center fade-up">
            <div className="flex items-center justify-center gap-2.5 select-none">
              <span
                className="text-white text-3xl font-bold tracking-tight"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic" }}
              >
                Ruddy
              </span>
              <span className="text-white/50 text-2xl font-thin">|</span>
              <span className="text-white text-sm font-semibold tracking-[0.3em] mt-1">CLICKS</span>
            </div>
            <p className="text-green-200 text-xs mt-2 italic fade-up-delay">
              Priceless moments deserve professional hands.
            </p>
          </div>
          <div style={{ height: "3px", background: "#c9a847" }} />
        </div>

        <div className="px-8 py-8 fade-up-delay2">
          <p className="text-center text-sm text-gray-500 mb-6">Sign in to your account</p>

          {/* Google Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-60 shadow-sm"
          >
            {googleLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>
            )}
            {googleLoading ? "Redirecting…" : "Continue with Google"}
          </button>

          {error && (
            <div className="mt-4 bg-red-50 text-red-600 text-sm rounded-lg px-3 py-2.5 text-center border border-red-100">
              {error}
            </div>
          )}

          <p className="text-center text-xs text-gray-400 mt-6">
            Only registered accounts can access this portal.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
