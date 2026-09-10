import type { ReactNode } from "react";
import { MapPin, Users } from "lucide-react";
import {
  STATUS_LABEL,
  effectiveStatus,
  formatCountdown,
  urgencyOf,
  type Listing,
} from "@/lib/foodconnect";

const URGENCY_STYLES: Record<string, { bar: string; chip: string }> = {
  fresh: { bar: "bg-forest-soft", chip: "bg-forest/10 text-forest" },
  soon: { bar: "bg-marigold", chip: "bg-marigold-soft text-[#8a5a12]" },
  urgent: { bar: "bg-brick", chip: "bg-brick-soft text-brick" },
  closed: { bar: "bg-muted-foreground", chip: "bg-muted text-muted-foreground" },
  done: { bar: "bg-forest-soft", chip: "bg-forest/10 text-forest" },
};

export function TicketCard({
  listing,
  now,
  meta,
  footer,
}: {
  listing: Listing;
  now: number;
  meta?: ReactNode;
  footer?: ReactNode;
}) {
  const urgency = urgencyOf(listing, now);
  const styles = URGENCY_STYLES[urgency]!;
  const status = effectiveStatus(listing, now);

  return (
    <article className="relative flex overflow-hidden rounded-lg border border-border bg-surface shadow-[0_1px_0_rgba(31,58,46,0.06)]">
      {/* ticket stub */}
      <div className="relative flex w-11 shrink-0 items-center justify-center bg-forest">
        <span className="font-display text-[13px] tracking-[0.22em] whitespace-nowrap text-paper [writing-mode:vertical-rl] rotate-180">
          {listing.token}
        </span>
      </div>
      <div className="relative">
        <span className="ticket-punch top-3" />
        <span className="ticket-punch bottom-3" />
      </div>

      <div className="min-w-0 flex-1 p-4 pl-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-display text-lg leading-tight text-forest">{listing.food_type}</h3>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${styles.chip}`}>
            {STATUS_LABEL[status]}
          </span>
        </div>

        <dl className="mt-2 space-y-1 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Users className="size-3.5" /> {listing.quantity} servings
          </div>
          <div className="flex items-start gap-1.5">
            <MapPin className="mt-0.5 size-3.5 shrink-0" />
            <span className="break-words">{listing.pickup_location}</span>
          </div>
        </dl>

        {meta}

        <div className="mt-3">
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full ${styles.bar}`}
              style={{
                width: `${Math.round(
                  Math.max(
                    0,
                    Math.min(
                      1,
                      (new Date(listing.safe_until).getTime() - now) /
                        Math.max(
                          new Date(listing.safe_until).getTime() -
                            new Date(listing.prep_time).getTime(),
                          1,
                        ),
                    ),
                  ) * 100,
                )}%`,
              }}
            />
          </div>
          <p
            className={`mt-1.5 text-xs font-medium ${
              urgency === "urgent"
                ? "text-brick"
                : urgency === "closed"
                  ? "text-muted-foreground"
                  : "text-forest"
            }`}
          >
            {urgency === "done"
              ? status === "delivered"
                ? "Delivered"
                : "Collected — on the way"
              : formatCountdown(listing.safe_until, now)}
          </p>
        </div>

        {footer ? <div className="mt-3">{footer}</div> : null}
      </div>
    </article>
  );
}
