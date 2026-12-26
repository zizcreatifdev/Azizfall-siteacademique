import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/cours")({
  head: () => ({
    meta: [
      { title: "Cours — AAF" },
      { name: "description", content: "Ressources pédagogiques et supports de cours en design graphique." },
    ],
  }),
  component: Cours,
});

type Cours = { id: string; titre: string; description: string | null; niveau: string | null; duree: string | null; image_url: string | null };

function Cours() {
  const [cours, setCours] = useState<Cours[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [niveauFilter, setNiveauFilter] = useState("Tous");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nom: "", email: "", cours: "" });

  useEffect(() => {
    supabase.from("cours").select("*").order("ordre", { ascending: true }).then(({ data }) => {
      if (data) setCours(data as Cours[]);
      setLoading(false);
    });
  }, []);

  const niveaux = useMemo(() => ["Tous", ...Array.from(new Set(cours.map((c) => c.niveau).filter(Boolean) as string[]))], [cours]);

  const filteredCours = useMemo(() => {
    return cours.filter((c) => {
      const matchNiveau = niveauFilter === "Tous" || c.niveau === niveauFilter;
      const q = searchQuery.toLowerCase();
      const matchSearch = !q || c.titre.toLowerCase().includes(q) || (c.description ?? "").toLowerCase().includes(q);
      return matchNiveau && matchSearch;
    });
  }, [cours, niveauFilter, searchQuery]);

  async function handleDemande(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("demandes_acces").insert({ nom: form.nom, email: form.email, cours_interesse: form.cours });
    if (error) toast.error("Erreur lors de l'envoi");
    else { toast.success("Demande envoyée !"); setShowForm(false); setForm({ nom: "", email: "", cours: "" }); }
  }

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10 sm:py-16">
        <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Enseignement</span>
        <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-tight tracking-wider text-foreground">
          Cours & Ressources
        </h1>
        <p className="mt-4 max-w-xl font-dm-serif text-lg italic text-foreground/50">
          Supports de cours, ressources pédagogiques et matériaux d'apprentissage.
        </p>

        {/* Search + filters */}
        <div className="mt-8 flex flex-col gap-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/30" />
            <input
              className="w-full rounded-sm border border-foreground/10 bg-background py-2 pl-9 pr-4 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors"
              placeholder="Rechercher un cours…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {niveaux.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {niveaux.map((n) => (
                <button
                  key={n}
                  onClick={() => setNiveauFilter(n)}
                  className={`rounded-full px-3 py-1 font-dm-sans text-xs transition-colors ${
                    niveauFilter === n ? "bg-primary text-primary-foreground" : "border border-foreground/10 text-foreground/50 hover:border-foreground/30"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* List */}
        <div className="mt-8 flex flex-col gap-4">
          {loading ? (
            [1, 2, 3].map((i) => (
              <div key={i} className="rounded-sm border border-foreground/10 p-6">
                <Skeleton className="h-6 w-1/2 mb-3" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))
          ) : filteredCours.length === 0 ? (
            <p className="py-12 text-center font-dm-serif text-xl italic text-foreground/30">Aucun cours trouvé.</p>
          ) : (
            filteredCours.map((c) => (
              <div key={c.id} className="rounded-sm border border-foreground/10 p-6 hover:border-foreground/20 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h2 className="font-dm-serif text-xl text-foreground">{c.titre}</h2>
                      {c.niveau && (
                        <span className="rounded-full border border-foreground/10 px-2 py-0.5 font-dm-sans text-[10px] text-foreground/40">{c.niveau}</span>
                      )}
                    </div>
                    {c.description && <p className="font-dm-sans text-sm text-foreground/50 line-clamp-2">{c.description}</p>}
                    {c.duree && <p className="mt-2 font-dm-sans text-xs text-foreground/30">{c.duree}</p>}
                  </div>
                  <button
                    onClick={() => { setShowForm(true); setForm((f) => ({ ...f, cours: c.titre })); }}
                    className="shrink-0 rounded-sm border border-foreground/10 px-3 py-2 font-dm-sans text-xs text-foreground/50 hover:border-primary hover:text-primary transition-colors"
                  >
                    Accès →
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Demande d'accès modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-sm bg-card border border-border p-8 shadow-xl">
              <h3 className="mb-6 font-dm-serif text-2xl text-foreground">Demande d'accès</h3>
              <form onSubmit={handleDemande} className="flex flex-col gap-4">
                <input className="rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors" placeholder="Nom complet *" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
                <input type="email" className="rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors" placeholder="Email *" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <input className="rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors" placeholder="Cours concerné" value={form.cours} onChange={(e) => setForm({ ...form, cours: e.target.value })} />
                <div className="flex gap-3">
                  <button type="submit" className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground">Envoyer</button>
                  <button type="button" onClick={() => setShowForm(false)} className="rounded-sm border border-foreground/10 px-4 py-2.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground transition-colors">Annuler</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
