import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function RatingPrompt({
  listingId,
  ratedBy,
  onDone,
}: {
  listingId: string;
  ratedBy: "donor" | "ngo";
  onDone?: () => void;
}) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!score) {
      toast.error("Pick a score from 1 to 5 first.");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("ratings")
      .insert({ listing_id: listingId, rated_by: ratedBy, score, comment: comment || null });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Thanks — feedback recorded.");
    onDone?.();
  }

  return (
    <div className="rounded-md border border-border bg-paper/60 p-3">
      <p className="text-xs font-medium text-forest">How did this handover go?</p>
      <div className="mt-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setScore(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="p-0.5"
          >
            <Star
              className={`size-5 ${n <= score ? "fill-marigold text-marigold" : "text-muted-foreground"}`}
            />
          </button>
        ))}
      </div>
      <input
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional note"
        className="mt-2 w-full rounded-md border border-input bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-forest"
      />
      <button
        type="button"
        onClick={submit}
        disabled={saving}
        className="mt-2 rounded-md bg-marigold px-3 py-1.5 text-xs font-semibold text-forest disabled:opacity-60"
      >
        {saving ? "Saving…" : "Send feedback"}
      </button>
    </div>
  );
}
