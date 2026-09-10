import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Keeps listing queries in sync live, with no manual refresh. */
export function useListingsRealtime(queryKeys: string[]) {
  const queryClient = useQueryClient();
  const key = queryKeys.join("|");

  useEffect(() => {
    const channel = supabase
      .channel(`listings-${key}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "listings" }, () => {
        for (const k of key.split("|")) {
          void queryClient.invalidateQueries({ queryKey: [k] });
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [key, queryClient]);
}
