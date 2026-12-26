import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { ZoomIn, ExternalLink, X } from "lucide-react";

export const Route = createFileRoute("/portfolio")({
  head: () => ({
    meta: [
      { title: "Portfolio — AAF" },
      { name: "description", content: "Travaux de design graphique et créations d'Abdoul Aziz Fall." },
    ],
  }),
  component: Portfolio,
});

type Item = { id: string; titre: string; description: string | null; type: string | null; categorie: string | null; image_url: string | null; lien: string | null };

function Portfolio() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState("Tous");
  const [selected, setSelected] = useState<Item | null>(null);

  useEffect(() => {
    supabase.from("portfolio_items").select("*").order("ordre", { ascending: true }).then(({ data }) => {
      if (data) setItems(data as Item[]);
      setLoading(false);
    });
  }, []);

  const categories = useMemo(() => ["Tous", ...Array.from(new Set(items.map((i) => i.categorie).filter(Boolean) as string[]))], [items]);
  const filtered = useMemo(() => catFilter === "Tous" ? items : items.filter((i) => i.categorie === catFilter), [items, catFilter]);

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10 sm:py-16">
        <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Portfolio</span>
        <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-tight tracking-wider text-foreground">
          Travaux & Créations
        </h1>

        {/* Category filters */}
        {categories.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCatFilter(c)}
                className={`rounded-full px-3 py-1 font-dm-sans text-xs transition-colors ${catFilter === c ? "bg-primary text-primary-foreground" : "border border-foreground/10 text-foreground/50 hover:border-foreground/30"}`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {/* Grid */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            [1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="aspect-square rounded-sm" />)
          ) : filtered.length === 0 ? (
            <p className="col-span-3 py-12 text-center font-dm-serif text-xl italic text-foreground/30">Aucun projet.</p>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="group relative aspect-square rounded-sm overflow-hidden border border-foreground/10 cursor-pointer"
                onClick={() => setSelected(item)}
              >
                {item.image_url ? (
                  <img src={item.image_url} alt={item.titre} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-foreground/5">
                    <span className="font-bebas text-5xl text-foreground/10">{item.titre.charAt(0)}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-4 text-center">
                  <ZoomIn className="h-6 w-6 text-primary" />
                  <h3 className="font-dm-serif text-lg text-foreground">{item.titre}</h3>
                  {item.categorie && <span className="font-dm-sans text-xs text-foreground/50">{item.categorie}</span>}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setSelected(null)}>
          <div className="relative w-full max-w-2xl rounded-sm bg-card border border-border shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setSelected(null)} className="absolute top-4 right-4 z-10 rounded-sm bg-background/80 p-1.5 text-foreground/50 hover:text-foreground transition-colors">
              <X className="h-4 w-4" />
            </button>
            {selected.image_url && <img src={selected.image_url} alt={selected.titre} className="w-full max-h-80 object-cover" />}
            <div className="p-6">
              <h2 className="font-dm-serif text-2xl text-foreground">{selected.titre}</h2>
              {selected.categorie && <p className="mt-1 font-dm-sans text-xs text-primary uppercase tracking-widest">{selected.categorie}</p>}
              {selected.description && <p className="mt-3 font-dm-sans text-sm text-foreground/60 leading-relaxed">{selected.description}</p>}
              {selected.lien && (
                <a href={selected.lien} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
                  <ExternalLink className="h-3.5 w-3.5" />
                  {selected.type === "plateforme" ? "Tester l'app" : "Voir en ligne"}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
