import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Download, LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { TicketCard } from "@/components/ticket-card";
import { RatingPrompt } from "@/components/rating-prompt";
import { useProfile } from "@/hooks/use-profile";
import { useNow } from "@/hooks/use-now";
import { useListingsRealtime } from "@/hooks/use-listings-realtime";
import { effectiveStatus, getBrowserLocation, type Listing } from "@/lib/foodconnect";

export const Route = createFileRoute("/_authenticated/donor")({
  component: DonorDashboard,
});

const HOURS = [1, 2, 3, 4, 6];

function DonorDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const now = useNow();
  const { data: profile, isLoading: profileLoading } = useProfile();
  console.log("FC render", { profile, listingsLen: undefined });

  useEffect(() => {
    if (!profileLoading && profile?.role === "ngo") navigate({ to: "/ngo", replace: true });
  }, [profile, profileLoading, navigate]);

  const { data: listings = [] } = useQuery({
    queryKey: ["donor-listings"],
    enabled: !!profile,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("donor_id", profile!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Listing[];
    },
  });

  const { data: ngos = [] } = useQuery({
    queryKey: ["ngo-names"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id,name").eq("role", "ngo");
      if (error) throw error;
      return data as { id: string; name: string }[];
    },
  });
  const ngoName = (id: string | null) => ngos.find((n) => n.id === id)?.name ?? "an NGO";

  useListingsRealtime(["donor-listings"]);

  const [foodType, setFoodType] = useState("");
  const [quantity, setQuantity] = useState("");
  const [pickup, setPickup] = useState("");
  const [hours, setHours] = useState(2);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [busy, setBusy] = useState(false);

  async function useMyLocation() {
    try {
      const c = await getBrowserLocation();
      setCoords(c);
      if (profile) {
        await supabase
          .from("profiles")
          .update({
            latitude: c.latitude,
            longitude: c.longitude,
            location_updated_at: new Date().toISOString(),
          })
          .eq("id", profile.id);
      }
      toast.success("Location captured for this listing.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read your location");
    }
  }

  async function postListing(e: React.FormEvent) {
    e.preventDefault();
    console.log("FC submit handler", { hasProfile: !!profile });
    if (!profile) return;
    setBusy(true);
    const nowDate = new Date();
    const { error } = await supabase.from("listings").insert({
      donor_id: profile.id,
      food_type: foodType,
      quantity: Number(quantity),
      pickup_location: pickup,
      latitude: coords?.latitude ?? profile.latitude,
      longitude: coords?.longitude ?? profile.longitude,
      prep_time: nowDate.toISOString(),
      safe_until: new Date(nowDate.getTime() + hours * 3600_000).toISOString(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setFoodType("");
    setQuantity("");
    setPickup("");
    toast.success("Posted — NGOs can see it right now.");
    void queryClient.invalidateQueries({ queryKey: ["donor-listings"] });
  }

  function exportCsv() {
    const rows = [
      ["token", "food_type", "servings", "pickup_location", "posted", "safe_until", "status"],
      ...listings.map((l) => [
        l.token,
        l.food_type,
        String(l.quantity),
        l.pickup_location,
        new Date(l.created_at).toISOString(),
        new Date(l.safe_until).toISOString(),
        effectiveStatus(l, now),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "foodconnect-donations.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const active = listings.filter(
    (l) => effectiveStatus(l, now) === "posted" || effectiveStatus(l, now) === "accepted",
  ).length;
  const delivered = listings
    .filter((l) => l.status === "delivered")
    .reduce((sum, l) => sum + l.quantity, 0);

  return (
    <AppShell
      profile={profile ?? null}
      title="Donor desk"
      subtitle="Post what is left over and watch it get claimed."
      stats={[
        { label: "Active listings", value: active },
        { label: "Servings delivered", value: delivered },
        { label: "NGOs on network", value: ngos.length },
      ]}
    >
      <div className="grid gap-8 xl:grid-cols-[380px_1fr]">
        <form
          onSubmit={postListing}
          className="h-fit space-y-4 rounded-lg border border-border bg-surface p-5"
        >
          <h2 className="font-display text-xl text-forest">Post surplus food</h2>

          <label className="block space-y-1">
            <span className={labelCls}>Food type</span>
            <input
              required
              value={foodType}
              onChange={(e) => setFoodType(e.target.value)}
              placeholder="Veg biryani, chapati, dal"
              className={inputCls}
            />
          </label>

          <label className="block space-y-1">
            <span className={labelCls}>Servings available</span>
            <input
              required
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={inputCls}
            />
          </label>

          <label className="block space-y-1">
            <span className={labelCls}>Pickup location</span>
            <input
              required
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              placeholder="Back gate, Grand Palace Hall, MG Road"
              className={inputCls}
            />
          </label>

          <label className="block space-y-1">
            <span className={labelCls}>Safe to eat for</span>
            <select
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className={inputCls}
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {h} hour{h > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={useMyLocation}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-forest px-3 py-2 text-sm font-medium text-forest hover:bg-forest hover:text-paper"
          >
            <LocateFixed className="size-4" />
            {coords ? "Location captured" : "Use my current location"}
          </button>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-marigold px-4 py-2.5 text-sm font-semibold text-forest hover:brightness-95 disabled:opacity-60"
          >
            {busy ? "Posting…" : "Post listing"}
          </button>
        </form>

        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-xl text-forest">Your listings</h2>
            {listings.length > 0 ? (
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-forest underline-offset-4 hover:underline"
              >
                <Download className="size-3.5" /> Export CSV
              </button>
            ) : null}
          </div>

          {listings.length === 0 ? (
            <EmptyState
              title="No listings yet"
              body="When a function ends or the counter closes, post what is left here — nearby NGOs get it instantly."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {listings.map((l) => (
                <TicketCard
                  key={l.id}
                  listing={l}
                  now={now}
                  meta={
                    l.accepted_by_ngo_id ? (
                      <p className="mt-2 text-xs text-forest">
                        Claimed by <span className="font-medium">{ngoName(l.accepted_by_ngo_id)}</span>
                      </p>
                    ) : null
                  }
                  footer={
                    l.status === "delivered" ? (
                      <RatingPrompt listingId={l.id} ratedBy="donor" />
                    ) : null
                  }
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

const inputCls =
  "w-full rounded-md border border-input bg-paper/50 px-3 py-2 text-sm outline-none focus:border-forest";
const labelCls = "text-xs font-medium uppercase tracking-wide text-muted-foreground";

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-surface/60 p-8 text-center">
      <p className="font-display text-lg text-forest">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
