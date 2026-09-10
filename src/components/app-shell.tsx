import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, PackageOpen, Truck } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/foodconnect";

type Stat = { label: string; value: string | number };

export function AppShell({
  profile,
  stats,
  title,
  subtitle,
  children,
}: {
  profile: Profile | null;
  stats: Stat[];
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-paper lg:flex">
      <aside className="bg-forest text-paper lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0">
        <div className="flex h-full flex-col gap-8 px-6 py-7">
          <div>
            <p className="font-display text-2xl leading-none tracking-tight text-paper">
              Food<span className="text-marigold">Connect</span>
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-paper/50">
              surplus routing desk
            </p>
          </div>

          <nav className="flex flex-col gap-1">
            <SideLink to="/donor" icon={<PackageOpen className="size-4" />} label="Donor desk" />
            <SideLink to="/ngo" icon={<Truck className="size-4" />} label="NGO feed" />
          </nav>

          <div className="space-y-3 border-t border-paper/15 pt-5">
            {stats.map((s) => (
              <div key={s.label} className="flex items-baseline justify-between gap-3">
                <span className="text-xs uppercase tracking-wide text-paper/55">{s.label}</span>
                <span className="font-display text-xl text-marigold">{s.value}</span>
              </div>
            ))}
          </div>

          <div className="mt-auto space-y-3 border-t border-paper/15 pt-5">
            <div>
              <p className="text-sm font-medium text-paper">{profile?.name ?? "—"}</p>
              <p className="text-xs text-paper/55">
                {profile?.role === "ngo"
                  ? profile.verified
                    ? "NGO · verified"
                    : "NGO · awaiting verification"
                  : (profile?.organisation_type ?? "Donor")}
              </p>
            </div>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-2 text-xs text-paper/70 underline-offset-4 hover:text-marigold hover:underline"
            >
              <LogOut className="size-3.5" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-8 sm:px-10">
        <header className="mb-8">
          <h1 className="font-display text-3xl tracking-tight text-forest sm:text-4xl">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
        </header>
        {children}
      </main>
    </div>
  );
}

function SideLink({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <Link
      to={to}
      activeProps={{ className: "bg-paper/12 text-paper" }}
      inactiveProps={{ className: "text-paper/65" }}
      className="flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors hover:bg-paper/10 hover:text-paper"
    >
      {icon}
      {label}
    </Link>
  );
}
