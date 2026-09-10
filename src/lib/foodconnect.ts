export type ListingStatus = "posted" | "accepted" | "pickedup" | "delivered" | "expired";

export type Profile = {
  id: string;
  role: "donor" | "ngo";
  name: string;
  phone: string | null;
  organisation_type: string | null;
  verified: boolean;
  latitude: number | null;
  longitude: number | null;
  location_updated_at: string | null;
  created_at: string;
};

export type Listing = {
  id: string;
  token: string;
  donor_id: string;
  food_type: string;
  quantity: number;
  pickup_location: string;
  latitude: number | null;
  longitude: number | null;
  prep_time: string;
  safe_until: string;
  status: ListingStatus;
  accepted_by_ngo_id: string | null;
  accepted_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  created_at: string;
};

export const STATUS_LABEL: Record<ListingStatus, string> = {
  posted: "Awaiting pickup",
  accepted: "Pickup accepted",
  pickedup: "Picked up",
  delivered: "Delivered",
  expired: "Window closed",
};

export type Urgency = "fresh" | "soon" | "urgent" | "closed" | "done";

export function windowFraction(listing: Listing, now: number) {
  const start = new Date(listing.prep_time).getTime();
  const end = new Date(listing.safe_until).getTime();
  const total = Math.max(end - start, 1);
  return Math.max(0, Math.min(1, (end - now) / total));
}

export function urgencyOf(listing: Listing, now: number): Urgency {
  if (listing.status === "pickedup" || listing.status === "delivered") return "done";
  const remaining = new Date(listing.safe_until).getTime() - now;
  if (remaining <= 0) return "closed";
  const fraction = windowFraction(listing, now);
  if (fraction > 0.5) return "fresh";
  if (fraction >= 0.22) return "soon";
  return "urgent";
}

export function effectiveStatus(listing: Listing, now: number): ListingStatus {
  return urgencyOf(listing, now) === "closed" ? "expired" : listing.status;
}

export function formatCountdown(target: string, now: number) {
  const ms = new Date(target).getTime() - now;
  if (ms <= 0) return "window closed";
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const seconds = Math.floor((ms % 60000) / 1000);
  if (hours > 0) return `${hours}h ${minutes}m left`;
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s left`;
  return `${seconds}s left`;
}

export function haversineKm(
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number,
): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function getBrowserLocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location is not available in this browser"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => reject(new Error(err.message || "Could not read your location")),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}
