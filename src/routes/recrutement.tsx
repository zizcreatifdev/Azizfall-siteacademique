import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, Banknote, CalendarDays, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/recrutement")({
  head: () => ({
    meta: [
      { title: "Recrutement — AAF" },
      { name: "description", content: "Offres de collaboration et postes ouverts au sein de l'équipe AAF." },
    ],
  }),
  component: Recrutement,
});

type Poste = { id: string; titre: string; description: string | null; missions: string | null; competences: string | null; duree: string | null; remuneration: number | null; devise: string | null; date_debut: string | null; date_fin: string | null; statut: string | null };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

function PosteCard({ p }: { p: Poste }) {
  const [open, setOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ nom: "", email: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const missions = p.missions ? p.missions.split("\n").filter(Boolean) : [];
  const competences = p.competences ? p.competences.split("\n").filter(Boolean) : [];
  const hasDetails = p.description || missions.length > 0 || competences.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const { error } = await supabase.from("candidatures").insert({ poste_id: p.id, nom: formData.nom, email: formData.email, message: formData.message || null, statut: "recu" });
    setSending(false);
    if (error) toast.error("Erreur lors de l'envoi. Veuillez réessayer.");
    else { toast.success("Candidature envoyée !"); setSent(true); }
  }

  return (
    <div className="rounded-sm border border-foreground/10 overflow-hidden transition-colors hover:border-foreground/20">
      <div className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h2 className="font-dm-serif text-2xl text-foreground">{p.titre}</h2>
              <span className="rounded-sm bg-green-500/15 px-2 py-0.5 font-dm-sans text-[10px] uppercase tracking-wider text-green-400">Ouvert</span>
            </div>
            <div className="flex flex-wrap gap-4 mt-3">
              {p.duree && <span className="inline-flex items-center gap-1.5 font-dm-sans text-sm text-foreground/50"><Clock className="h-3.5 w-3.5 text-primary" /> {p.duree}</span>}
              {p.remuneration && <span className="inline-flex items-center gap-1.5 font-dm-sans text-sm text-foreground/50"><Banknote className="h-3.5 w-3.5 text-primary" /> {p.remuneration.toLocaleString("fr-FR")} {p.devise ?? "FCFA"}/mois</span>}
              {(p.date_debut || p.date_fin) && (
                <span className="inline-flex items-center gap-1.5 font-dm-sans text-sm text-foreground/50">
                  <CalendarDays className="h-3.5 w-3.5 text-primary" />
                  {p.date_debut ? new Date(p.date_debut).toLocaleDateString("fr-FR", { month: "short", year: "numeric" }) : "—"}
                  {p.date_fin ? ` → ${new Date(p.date_fin).toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}` : ""}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button onClick={() => { setOpen(true); setShowForm(true); }} className="rounded-sm bg-primary px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground">
              Postuler →
            </button>
            {hasDetails && (
              <button onClick={() => setOpen((v) => !v)} className="rounded-sm border border-foreground/10 px-3 py-2.5 text-foreground/40 transition-colors hover:border-foreground/30 hover:text-foreground">
                {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {open && hasDetails && (
        <div className="border-t border-foreground/10 bg-foreground/[0.02] px-6 sm:px-8 py-6 flex flex-col gap-6">
          {p.description && (
            <div>
              <h3 className="mb-3 font-dm-sans text-[10px] uppercase tracking-[0.2em] text-primary">À propos du poste</h3>
              <div className="font-dm-sans text-sm leading-relaxed text-foreground/60" dangerouslySetInnerHTML={{ __html: p.description.trimStart().startsWith("<") ? p.description : `<p>${p.description}</p>` }} />
            </div>
          )}
          {missions.length > 0 && (
            <div>
              <h3 className="mb-3 font-dm-sans text-[10px] uppercase tracking-[0.2em] text-primary">Missions principales</h3>
              <ul className="flex flex-col gap-2">
                {missions.map((m, i) => (
                  <li key={i} className="flex items-start gap-2 font-dm-sans text-sm text-foreground/60">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {competences.length > 0 && (
            <div>
              <h3 className="mb-3 font-dm-sans text-[10px] uppercase tracking-[0.2em] text-primary">Compétences requises</h3>
              <ul className="flex flex-col gap-2">
                {competences.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 font-dm-sans text-sm text-foreground/60">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sent ? (
            <div className="flex items-center gap-2 rounded-sm bg-green-500/10 px-4 py-3 font-dm-sans text-sm text-green-400">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500/20 text-xs font-bold">✓</span>
              Candidature envoyée !
            </div>
          ) : !showForm ? (
            <button onClick={() => setShowForm(true)} className="self-start rounded-sm bg-primary px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground">
              Postuler pour ce poste →
            </button>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 border-t border-foreground/10 pt-4">
              <h3 className="font-dm-sans text-[10px] uppercase tracking-[0.2em] text-primary">Votre candidature</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input className={inputCls} placeholder="Nom complet *" required value={formData.nom} onChange={(e) => setFormData({ ...formData, nom: e.target.value })} />
                <input type="email" className={inputCls} placeholder="Adresse e-mail *" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
              </div>
              <textarea className={inputCls} rows={3} placeholder="Présentez-vous brièvement…" value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} />
              <div className="flex items-center gap-3">
                <button type="submit" disabled={sending} className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50">
                  {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Envoyer ma candidature
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="font-dm-sans text-xs text-foreground/30 hover:text-foreground transition-colors">Annuler</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function Recrutement() {
  const [postes, setPostes] = useState<Poste[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("postes").select("*").eq("statut", "ouvert").order("created_at", { ascending: false }).then(({ data }) => {
      if (data) setPostes(data as Poste[]);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10 sm:py-16">
        <div className="mb-12">
          <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Recrutement</span>
          <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-tight tracking-wider text-foreground">
            Rejoindre l'équipe
          </h1>
          <p className="mt-4 max-w-xl font-dm-serif text-lg italic text-foreground/50">
            Collaborez sur des projets de recherche et de création en design graphique.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-sm border border-foreground/10 p-8">
                <Skeleton className="h-7 w-1/2 mb-4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : postes.length === 0 ? (
          <div className="rounded-sm border border-foreground/10 p-12 text-center">
            <p className="font-dm-serif text-xl italic text-foreground/30">Aucun poste ouvert actuellement.</p>
            <p className="mt-3 font-dm-sans text-sm text-foreground/25">
              Candidature spontanée ? <Link to="/contact" className="text-primary hover:underline">Écrivez-nous</Link>.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="mb-2 font-dm-sans text-xs text-foreground/30">{postes.length} poste{postes.length > 1 ? "s" : ""} ouvert{postes.length > 1 ? "s" : ""}</p>
            {postes.map((p) => <PosteCard key={p.id} p={p} />)}
          </div>
        )}

        {!loading && postes.length > 0 && (
          <div className="mt-12 rounded-sm border border-foreground/10 bg-foreground/[0.02] p-8 text-center">
            <p className="font-dm-serif text-lg italic text-foreground/50">Vous ne trouvez pas le poste qui vous correspond ?</p>
            <Link to="/contact" className="mt-4 inline-flex items-center gap-2 font-dm-sans text-sm font-semibold uppercase tracking-widest text-primary transition-colors hover:text-accent">
              Candidature spontanée →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
