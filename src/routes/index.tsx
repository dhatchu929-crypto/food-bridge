import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FoodConnect — surplus food to NGOs before it spoils" },
      {
        name: "description",
        content:
          "FoodConnect links hotels, restaurants, marriage halls and canteens with nearby NGOs so surplus food is collected inside its safe-to-eat window.",
      },
      { property: "og:title", content: "FoodConnect — surplus food routing desk" },
      {
        property: "og:description",
        content:
          "Post surplus food, let nearby NGOs claim the pickup, and track it through to delivery.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <span className="font-display text-2xl tracking-tight text-forest">
          Food<span className="text-marigold">Connect</span>
        </span>
        <Link
          to="/auth"
          className="rounded-md bg-forest px-4 py-2 text-sm font-medium text-paper hover:bg-forest-soft"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-20">
        <section className="border-y border-border py-16">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            surplus food routing desk
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.05] tracking-tight text-forest sm:text-6xl">
            Move good food while it is still good.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground">
            Hotels, halls and canteens post what is left over. Nearby NGOs see it the instant it
            lands, claim the pickup, and log the delivery — all inside the safe-to-eat window.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/auth"
              className="rounded-md bg-marigold px-5 py-2.5 text-sm font-semibold text-forest hover:brightness-95"
            >
              Post surplus food
            </Link>
            <Link
              to="/auth"
              className="rounded-md border border-forest px-5 py-2.5 text-sm font-semibold text-forest hover:bg-forest hover:text-paper"
            >
              Collect as an NGO
            </Link>
          </div>
        </section>

        <section className="grid gap-6 py-14 sm:grid-cols-3">
          {[
            {
              t: "Ticketed listings",
              d: "Every batch gets a token like FC-014 so kitchen staff and volunteers refer to the same thing.",
            },
            {
              t: "Live safe-eat clock",
              d: "Cards shift from green to amber to red as the window narrows, so nothing is claimed too late.",
            },
            {
              t: "Nearest first",
              d: "NGOs who share their location can sort the feed by distance and see how far each pickup is.",
            },
          ].map((c) => (
            <div key={c.t} className="rounded-lg border border-border bg-surface p-5">
              <h2 className="font-display text-xl text-forest">{c.t}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{c.d}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
