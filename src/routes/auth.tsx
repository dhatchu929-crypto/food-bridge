import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — FoodConnect surplus food routing" },
      {
        name: "description",
        content:
          "Sign in or register as a food donor or NGO to post and collect surplus food before it goes to waste.",
      },
      { property: "og:title", content: "Sign in — FoodConnect" },
      {
        property: "og:description",
        content: "Donor and NGO accounts for FoodConnect surplus food routing.",
      },
    ],
  }),
  component: AuthPage,
});

const ORG_TYPES = ["hotel", "restaurant", "marriage hall", "event organiser", "canteen"];

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<"donor" | "ngo">("donor");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [orgType, setOrgType] = useState(ORG_TYPES[0]!);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      navigate({ to: profile?.role === "ngo" ? "/ngo" : "/donor", replace: true });
    });
  }, [navigate]);

  async function routeAfterLogin(userId: string) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    navigate({ to: profile?.role === "ngo" ? "/ngo" : "/donor", replace: true });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              role,
              name,
              phone,
              organisation_type: role === "donor" ? orgType : null,
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success("Account created — check your email to confirm, then sign in.");
          setMode("signin");
          return;
        }
        await routeAfterLogin(data.user!.id);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await routeAfterLogin(data.user.id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1fr_460px]">
      <div className="hidden flex-col justify-between bg-forest px-12 py-12 text-paper lg:flex">
        <Link to="/" className="font-display text-2xl tracking-tight">
          Food<span className="text-marigold">Connect</span>
        </Link>
        <div className="max-w-md">
          <h2 className="font-display text-4xl leading-tight">
            Good food, moved before the window closes.
          </h2>
          <p className="mt-4 text-sm text-paper/70">
            Kitchens and halls post what is left over. Nearby NGOs see it instantly, claim the
            pickup and log the delivery.
          </p>
        </div>
        <p className="text-xs text-paper/45">Operations desk for surplus food redistribution</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4">
          <div>
            <h1 className="font-display text-3xl text-forest">
              {mode === "signin" ? "Sign in" : "Create an account"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "signin"
                ? "Donors and NGOs use the same door."
                : "Pick the side of the handover you are on."}
            </p>
          </div>

          {mode === "signup" ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                {(["donor", "ngo"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-md border px-3 py-2 text-sm font-medium ${
                      role === r
                        ? "border-forest bg-forest text-paper"
                        : "border-border bg-surface text-forest"
                    }`}
                  >
                    {r === "donor" ? "Food donor" : "NGO / volunteer"}
                  </button>
                ))}
              </div>

              <Field label="Organisation name">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                  placeholder={role === "donor" ? "Grand Palace Hall" : "Annapurna Trust"}
                />
              </Field>

              {role === "donor" ? (
                <Field label="Organisation type">
                  <select
                    value={orgType}
                    onChange={(e) => setOrgType(e.target.value)}
                    className={inputCls}
                  >
                    {ORG_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : null}

              <Field label="Phone">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputCls}
                  placeholder="+91 98765 43210"
                />
              </Field>
            </>
          ) : null}

          <Field label="Email">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Password">
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
          </Field>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-marigold px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:brightness-95 disabled:opacity-60"
          >
            {busy ? "Working…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>

          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-forest hover:underline"
          >
            {mode === "signin"
              ? "New here? Create an account"
              : "Already registered? Sign in instead"}
          </button>
        </form>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus:border-forest";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
