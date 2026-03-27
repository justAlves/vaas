"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Loader2, LogOut, Video, BarChart2, FolderOpen, Key } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="min-h-screen bg-base-100 flex items-center justify-center">
        <Loader2 className="text-primary animate-spin" size={24} />
      </div>
    );
  }

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      {/* Navbar */}
      <div className="navbar bg-base-200 border-b border-base-300 px-6">
        <div className="navbar-start">
          <span className="font-mono font-bold tracking-[0.25em] text-sm uppercase text-primary">
            StreamVault
          </span>
        </div>
        <div className="navbar-end gap-4">
          <span className="text-base-content/40 text-sm font-mono hidden sm:block">
            {session?.user.email}
          </span>
          <button
            onClick={handleSignOut}
            className="btn btn-ghost btn-sm gap-2 font-mono text-xs tracking-widest uppercase"
          >
            <LogOut size={13} />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main */}
      <main className="flex-1 px-6 py-10">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl font-bold text-base-content mb-1">
            Welcome, {session?.user.name}
          </h1>
          <p className="text-base-content/40 text-sm mb-10">
            Your video infrastructure dashboard.
          </p>

          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {[
              { icon: Video, label: "Videos", value: "0", unit: "uploaded" },
              { icon: BarChart2, label: "Streams", value: "0", unit: "active" },
              { icon: FolderOpen, label: "Collections", value: "0", unit: "created" },
              { icon: Key, label: "API Keys", value: "0", unit: "active" },
            ].map(({ icon: Icon, label, value, unit }) => (
              <div key={label} className="card bg-base-200 border border-base-300">
                <div className="card-body p-5 gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-widest uppercase text-base-content/40">
                      {label}
                    </span>
                    <Icon size={14} className="text-base-content/20" />
                  </div>
                  <div>
                    <span className="text-2xl font-bold text-base-content">
                      {value}
                    </span>
                    <span className="text-xs font-mono text-base-content/20 ml-2">
                      {unit}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Empty state */}
          <div className="card bg-base-200 border border-base-300 border-dashed">
            <div className="card-body items-center justify-center py-16 gap-3">
              <Video size={32} className="text-base-300" />
              <p className="text-base-content/40 text-sm">No videos yet</p>
              <p className="font-mono text-[10px] text-base-content/20 tracking-widest uppercase">
                Upload your first video to get started
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 border-t border-base-300 flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
        <span className="font-mono text-[10px] tracking-widest uppercase text-base-content/20">
          Systems Nominal
        </span>
        <span className="font-mono text-[10px] text-base-content/10">|</span>
        <span className="font-mono text-[10px] tracking-widest uppercase text-base-content/20">
          API_V2.0
        </span>
      </footer>
    </div>
  );
}
