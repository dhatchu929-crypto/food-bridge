import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { LocateFixed } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";
import { TicketCard } from "@/components/ticket-card";
import { RatingPrompt } from "@/components/rating-prompt";
import { EmptyState } from "@/routes/_authenticated/donor";
import { useProfile } from "@/hooks/use-profile";
import { useNow } from "@/hooks/use-now";
import { useListingsRealtime } from "@/hooks/use-listings-realtime";
import { getBrowserLocation, haversineKm, urgencyOf, type Listing } from "@/lib/foodconnect";

export const Route = createFileRoute("/_authenticated/ngo")({
  component: NgoDashboard,
});

function NgoDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const now = useNow();
  const { data: profile, isLoading: profileLoading } = useProfile();

  useEffect(() => {
    if (!profileLoading && profile?.role === "donor") navigate({ to: "/donor", replace: true });
  }, [profile, profileLoading, navigate]);

  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [sortByDistance, setSortByDistance] = useState(false);

  useEffect(() => {
    if (profile?.latitude != null && profile.longitude != null && !coords) {
      setCoords({ latitude: profile.latitude, longitude: profile.longitude });
    }
  }, [profile, coords]);

  const { data: listings = [] } = useQuery({
    queryKey: ["ngo-listings"],
    enabled: !!profile,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .order("safe_until", { ascending: true });
      if (error) throw error;
      return data as Listing[];
    },
  });

  const { data: donors = [] } = useQuery({
    queryKey: ["donor-names"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,name,organisation_type")
        .eq("role", "donor");
      if (error) throw error;
      return data as { id: string; name: string; organisation_type: string | null }[];
    },
  });
  const donorOf = (id: string) => donors.find((d) => d.id === id);

  useListingsRealtime(["ngo-listings"]);

  const distanceOf = (l: Listing) =>
    coords && l.latitude != null && l.longitude != null
      ? haversineKm(coords.latitude, coords.longitude, l.latitude, l.longitude)
      : null;

  const feed = useMemo(() => {
    const open = listings.filter(
      (l) => l.status === "posted" && urgencyOf(l, now) !== "closed",
    );
    if (!sortByDistance || !coords) {
      return [...open].sort(
        (a, b) => new Date(a.safe_until).getTime() - new Date(b.safe_until).getTime(),
      );
    }
    return [...open].sort((a, b) => (distanceOf(a) ?? 1e9) - (distanceOf(b) ?? 1e9));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listings, sortByDistance, coords, now]);

  const mine = listings.filter(
    (l) =>
      l.accepted_by_ngo_id === profile?.id && (l.status === "accepted" || l.status === "pickedup"),
  );
  const done = listings
    .filter((l) => l.accepted_by_ngo_id === profile?.id && l.status === "delivered")
    .sort(
      (a, b) => new Date(b.delivered_at ?? 0).getTime() - new Date(a.delivered_at ?? 0).getTime(),
    )
    .slice(0, 6);

  async function shareLocation() {
    try {
      const c = await getBrowserLocation();
      setCoords(c);
      setSortByDistance(true);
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
      toast.success("Location shared — you can sort by nearest now.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read your location");
    }
  }

  async function update(listing: Listing, patch: Partial<Listing>) {
    const { error } = await supabase.from("listings").update(patch).eq("id", listing.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["ngo-listings"] });
  }

  const accept = (l: Listing) =>
    update(l, {
      status: "accepted",
      accepted_by_ngo_id: profile!.id,
      accepted_at: new Date().toISOString(),
    }).then(() => toast.success(`${l.token} is yours — head over.`));

  const markPickedUp = (l: Listing) =>
    update(l, { status: "pickedup", picked_up_at: new Date().toISOString() });

  const markDelivered = (l: Listing) =>
    update(l, { status: "delivered", delivered_at: new Date().toISOString() });

  const deliveredServings = done.reduce((s, l) => s + l.quantity, 0);

  return (
    <AppShell
      profile={profile ?? null}
      title="NGO feed"
      subtitle="Live surplus near you. Claim it, collect it, log the delivery."
      stats={[
        { label: "Open listings", value: feed.length },
        { label: "Servings delivered", value: deliveredServings },
        { label: "Donors on network", value: donors.length },
      ]}
    >
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <button
          onClick={shareLocation}
          className="inline-flex items-center gap-2 rounded-md border border-forest px-3 py-2 text-sm font-medium text-forest hover:bg-forest hover:text-paper"
        >
          <LocateFixed className="size-4" />
          {coords ? "Update my location" : "Share my location"}
        </button>
        {coords ? (
          <div className="inline-flex overflow-hidden rounded-md border border-border">
            {(
              [
                ["Soonest deadline", false],
                ["Nearest first", true],
              ] as const
            ).map(([label, value]) => (
              <button
                key={label}
                onClick={() => setSortByDistance(value)}
                className={`px-3 py-2 text-xs font-medium ${
                  sortByDistance === value ? "bg-forest text-paper" : "bg-surface text-forest"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <section className="mb-10">
        <h2 className="mb-4 font-display text-xl text-forest">Available now</h2>
        {feed.length === 0 ? (
          <EmptyState
            title="Nothing open right now"
            body="New listings appear here the second a donor posts them — no need to refresh."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {feed.map((l) => {
              const d = distanceOf(l);
              const donor = donorOf(l.donor_id);
              return (
                <TicketCard
                  key={l.id}
                  listing={l}
                  now={now}
                  meta={
                    <p className="mt-2 text-xs text-muted-foreground">
                      {donor?.name ?? "Donor"}
                      {donor?.organisation_type ? ` · ${donor.organisation_type}` : ""}
                      {d != null ? ` · ${d.toFixed(1)} km away` : ""}
                    </p>
                  }
                  footer={
                    <button
                      onClick={() => accept(l)}
                      className="w-full rounded-md bg-marigold px-3 py-2 text-sm font-semibold text-forest hover:brightness-95"
                    >
                      Accept pickup
                    </button>
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      <section className="mb-10">
        <h2 className="mb-4 font-display text-xl text-forest">Your accepted pickups</h2>
        {mine.length === 0 ? (
          <EmptyState
            title="No pickups in hand"
            body="Accept a listing above and it moves here so you can track collection and delivery."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {mine.map((l) => (
              <TicketCard
                key={l.id}
                listing={l}
                now={now}
                meta={
                  <p className="mt-2 text-xs text-muted-foreground">
                    {donorOf(l.donor_id)?.name ?? "Donor"}
                  </p>
                }
                footer={
                  l.status === "accepted" ? (
                    <button
                      onClick={() => markPickedUp(l)}
                      className="w-full rounded-md bg-forest px-3 py-2 text-sm font-semibold text-paper hover:bg-forest-soft"
                    >
                      Mark picked up
                    </button>
                  ) : (
                    <button
                      onClick={() => markDelivered(l)}
                      className="w-full rounded-md bg-forest px-3 py-2 text-sm font-semibold text-paper hover:bg-forest-soft"
                    >
                      Mark delivered
                    </button>
                  )
                }
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl text-forest">Recently delivered</h2>
        {done.length === 0 ? (
          <EmptyState
            title="No deliveries logged yet"
            body="Completed pickups land here as a running record of what your team moved."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {done.map((l) => (
              <TicketCard
                key={l.id}
                listing={l}
                now={now}
                footer={<RatingPrompt listingId={l.id} ratedBy="ngo" />}
              />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
