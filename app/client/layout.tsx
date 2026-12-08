import ClientHeader from "@/components/client/header";
import PushProvider from "@/components/push-provider";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#f0f4f0" }}>
      <ClientHeader />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        {children}
      </main>
      <PushProvider />
    </div>
  );
}
