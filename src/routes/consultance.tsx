import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/consultance")({
  head: () => ({
    meta: [
      { title: "Consultance — Abdoul Aziz Fall" },
      { name: "description", content: "Missions de communication stratégique, conseil et événements institutionnels." },
    ],
  }),
  component: ConsultancePage,
});

type Consultance = {
  id: string;
  titre: string;
  description: string | null;
  photo_url: string | null;
};

function ConsultancePage() {
  const [items, setItems] = useState<Consultance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("consultances")
      .select("id,titre,description,photo_url")
      .eq("visible", true)
      .order("ordre", { ascending: true })
      .then(({ data }) => {
        if (data) setItems(data as Consultance[]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-background pt-16">

      {/* Header */}
      <section className="border-b border-foreground/10 py-20 px-4">
        <div className="mx-auto max-w-4xl">
          <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">
            Conseil
          </span>
          <h1
            className="mt-1 font-bebas uppercase tracking-wider text-foreground leading-tight"
            style={{ fontSize: "clamp(3rem,8vw,5.5rem)" }}
          >
            Communication stratégique
          </h1>
          <p className="mt-4 font-dm-serif text-base italic text-foreground/45 max-w-xl leading-relaxed">
            Conseil, coordination et organisation d'événements à l'échelle internationale.
            Accompagnement des institutions dans leurs stratégies de communication.
          </p>
        </div>
      </section>

      {/* Missions */}
      <section className="py-20 px-4">
        <div className="mx-auto max-w-4xl">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-sm border border-foreground/10 overflow-hidden">
                  <div className="h-52 bg-foreground/5 animate-pulse" />
                  <div className="p-5 flex flex-col gap-2">
                    <div className="h-4 bg-foreground/10 rounded animate-pulse w-3/4" />
                    <div className="h-3 bg-foreground/5 rounded animate-pulse w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-sm border border-dashed border-foreground/15 p-16 text-center">
              <p className="font-dm-serif text-2xl text-foreground/40">Missions à venir</p>
              <p className="font-dm-sans text-sm text-foreground/25 mt-3">
                Les missions de consultance seront ajoutées prochainement.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {items.map((c) => (
                <div
                  key={c.id}
                  className="group rounded-sm border border-foreground/10 overflow-hidden hover:border-foreground/25 transition-colors"
                >
                  {c.photo_url ? (
                    <div className="relative h-52 overflow-hidden bg-black">
                      <img
                        src={c.photo_url}
                        alt={c.titre}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    </div>
                  ) : (
                    <div className="h-52 bg-foreground/[0.03] flex items-center justify-center border-b border-foreground/10">
                      <span className="font-bebas text-5xl tracking-widest text-foreground/10">AAF</span>
                    </div>
                  )}
                  <div className="p-5">
                    <h2 className="font-dm-serif text-lg text-foreground leading-snug">{c.titre}</h2>
                    {c.description && (
                      <p className="mt-2 font-dm-sans text-sm text-foreground/50 leading-relaxed line-clamp-3">
                        {c.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-foreground/10 py-16 px-4 bg-foreground/[0.015]">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <p className="font-bebas text-3xl uppercase tracking-wider text-foreground">
              Un projet de communication ?
            </p>
            <p className="font-dm-serif text-base italic text-foreground/45 mt-1">
              Disponible pour des missions d'envergure nationale ou internationale.
            </p>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-sm bg-primary px-7 py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors shrink-0"
          >
            Discuter d'une mission <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

    </div>
  );
}
