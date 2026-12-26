import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Download, Lock, FileText, Timer, ChevronDown, ChevronRight, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/cours")({
  head: () => ({
    meta: [
      { title: "Cours — AAF" },
      { name: "description", content: "Ressources pédagogiques et supports de cours." },
    ],
  }),
  component: CoursPage,
});

// ── Types ─────────────────────────────────────────────────────────────────────

type CoursModule = { id: string; titre: string; description: string | null; niveau: string | null; duree: string | null; image_url: string | null };
type FichierType = "support_cours" | "exercice_application" | "exercice_perfectionnement" | "projet";
type Fichier = { id: string; cours_id: string; nom: string; type: FichierType; fichier_path: string; fichier_nom: string; taille_bytes: number | null; disponible_depuis: string | null };

// ── Constants ─────────────────────────────────────────────────────────────────

const NIVEAUX = ["L1", "L2", "L3", "M1", "M2", "Autre"];
const DUREE_H = 72;
const WAIT_S = 60;

const FILE_LABELS: Record<FichierType, { label: string; color: string; order: number }> = {
  support_cours:              { label: "Support de cours",           color: "bg-blue-500/15 text-blue-400 border-blue-500/20", order: 0 },
  exercice_application:       { label: "Exercices d'application",    color: "bg-amber-500/15 text-amber-400 border-amber-500/20", order: 1 },
  exercice_perfectionnement:  { label: "Exercices de perfectionnement", color: "bg-purple-500/15 text-purple-400 border-purple-500/20", order: 2 },
  projet:                     { label: "Projet",                     color: "bg-green-500/15 text-green-400 border-green-500/20", order: 3 },
};

const inputCls = "w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2.5 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none transition-colors";

// ── Helpers ───────────────────────────────────────────────────────────────────

function isActive(f: Fichier): boolean {
  if (f.type !== "support_cours") return true;
  if (!f.disponible_depuis) return false;
  const exp = new Date(new Date(f.disponible_depuis).getTime() + DUREE_H * 3600 * 1000);
  return new Date() < exp;
}

function remaining(f: Fichier): string {
  if (!f.disponible_depuis) return "";
  const exp = new Date(new Date(f.disponible_depuis).getTime() + DUREE_H * 3600 * 1000);
  const h = Math.max(0, Math.ceil((exp.getTime() - Date.now()) / 3600000));
  return `${h}h restantes`;
}

function formatBytes(b: number | null) {
  if (!b) return "";
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} Ko`;
  return `${(b / 1024 / 1024).toFixed(1)} Mo`;
}

// ── Main Page ─────────────────────────────────────────────────────────────────

function CoursPage() {
  const [cours, setCours] = useState<CoursModule[]>([]);
  const [fichiers, setFichiers] = useState<Fichier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [niveauFilter, setNiveauFilter] = useState("Tous");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [dlTarget, setDlTarget] = useState<Fichier | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("cours").select("*").order("ordre", { ascending: true }),
      supabase.from("cours_fichiers").select("*").order("created_at", { ascending: false }),
    ]).then(([c, f]) => {
      if (c.data) setCours(c.data as CoursModule[]);
      if (f.data) setFichiers(f.data as Fichier[]);
      setLoading(false);
    });
  }, []);

  const niveaux = useMemo(() => ["Tous", ...Array.from(new Set(cours.map((c) => c.niveau).filter(Boolean) as string[]))], [cours]);

  const filtered = useMemo(() => {
    return cours.filter((c) => {
      if (niveauFilter !== "Tous" && c.niveau !== niveauFilter) return false;
      const q = search.toLowerCase();
      return !q || c.titre.toLowerCase().includes(q) || (c.description ?? "").toLowerCase().includes(q);
    });
  }, [cours, niveauFilter, search]);

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-10 sm:py-16">
        {/* Header */}
        <span className="font-dm-sans text-xs uppercase tracking-[0.2em] text-primary">Enseignement</span>
        <h1 className="mt-2 font-bebas text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-tight tracking-wider text-foreground">
          Cours & Ressources
        </h1>
        <p className="mt-4 max-w-xl font-dm-serif text-lg italic text-foreground/50">
          Supports de cours, exercices et projets. Cliquez sur un module pour voir les fichiers disponibles.
        </p>

        {/* Search + filters */}
        <div className="mt-8 flex flex-col gap-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/30" />
            <input className="w-full rounded-sm border border-foreground/10 bg-background py-2 pl-9 pr-4 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors"
              placeholder="Rechercher un cours…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {niveaux.length > 2 && (
            <div className="flex flex-wrap gap-2">
              {niveaux.map((n) => (
                <button key={n} onClick={() => setNiveauFilter(n)}
                  className={`rounded-full px-3 py-1 font-dm-sans text-xs transition-colors ${niveauFilter === n ? "bg-primary text-white" : "border border-foreground/10 text-foreground/50 hover:border-foreground/30"}`}>
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Modules */}
        <div className="mt-8 flex flex-col gap-3">
          {loading ? (
            [1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-sm" />)
          ) : filtered.length === 0 ? (
            <p className="py-12 text-center font-dm-serif text-xl italic text-foreground/30">Aucun cours trouvé.</p>
          ) : filtered.map((c) => {
            const fics = fichiers.filter((f) => f.cours_id === c.id);
            const isOpen = expanded === c.id;
            const activeFics = fics.filter(isActive);
            return (
              <div key={c.id} className="rounded-sm border border-foreground/10 overflow-hidden">
                <div className="flex items-center gap-3 p-5 cursor-pointer select-none hover:bg-foreground/[0.02] transition-colors"
                  onClick={() => setExpanded(isOpen ? null : c.id)}>
                  {isOpen ? <ChevronDown className="h-4 w-4 text-foreground/30 shrink-0" /> : <ChevronRight className="h-4 w-4 text-foreground/30 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="font-dm-serif text-xl text-foreground">{c.titre}</h2>
                      {c.niveau && <span className="rounded-full border border-foreground/10 px-2 py-0.5 font-dm-sans text-[10px] text-foreground/40">{c.niveau}</span>}
                    </div>
                    {c.duree && <p className="font-dm-sans text-xs text-foreground/30 mt-0.5">{c.duree}</p>}
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    {activeFics.length > 0 && (
                      <span className="rounded-sm bg-primary/10 px-2 py-1 font-dm-sans text-[10px] font-semibold text-primary">{activeFics.length} fichier{activeFics.length !== 1 ? "s" : ""}</span>
                    )}
                    {fics.length > activeFics.length && (
                      <span className="rounded-sm bg-foreground/8 px-2 py-1 font-dm-sans text-[10px] text-foreground/30">{fics.length - activeFics.length} verrouillé{fics.length - activeFics.length !== 1 ? "s" : ""}</span>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-foreground/8 p-5 flex flex-col gap-3">
                    {c.description && (
                      <div className="font-dm-sans text-sm text-foreground/60 leading-relaxed mb-2"
                        dangerouslySetInnerHTML={{ __html: c.description }} />
                    )}
                    {fics.length === 0 ? (
                      <p className="py-4 text-center font-dm-sans text-sm text-foreground/25 italic">Aucun fichier pour ce module.</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {Object.entries(FILE_LABELS).sort((a, b) => a[1].order - b[1].order).map(([type, info]) => {
                          const typeFics = fics.filter((f) => f.type === type);
                          if (typeFics.length === 0) return null;
                          return (
                            <div key={type}>
                              <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30 mb-1.5">{info.label}</p>
                              {typeFics.map((f) => <FichierRow key={f.id} f={f} onDownload={() => setDlTarget(f)} />)}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {dlTarget && <DownloadModal fichier={dlTarget} onClose={() => setDlTarget(null)} />}
    </div>
  );
}

// ── Fichier Row ───────────────────────────────────────────────────────────────

function FichierRow({ f, onDownload }: { f: Fichier; onDownload: () => void }) {
  const active = isActive(f);
  const info = FILE_LABELS[f.type];
  return (
    <div className={`flex items-center gap-3 rounded-sm border px-4 py-3 ${active ? "border-foreground/10 hover:border-foreground/20" : "border-foreground/5 opacity-60"} transition-colors`}>
      <FileText className={`h-4 w-4 shrink-0 ${active ? "text-foreground/40" : "text-foreground/20"}`} />
      <div className="flex-1 min-w-0">
        <p className="font-dm-sans text-sm text-foreground truncate">{f.nom}</p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <span className={`rounded-sm border px-1.5 py-0.5 font-dm-sans text-[10px] font-semibold uppercase tracking-wider ${info.color}`}>{info.label}</span>
          {f.taille_bytes && <span className="font-dm-sans text-[10px] text-foreground/25">{formatBytes(f.taille_bytes)}</span>}
          {f.type === "support_cours" && active && f.disponible_depuis && (
            <span className="inline-flex items-center gap-1 font-dm-sans text-[10px] text-green-400">
              <Timer className="h-3 w-3" />{remaining(f)}
            </span>
          )}
        </div>
      </div>
      {active ? (
        <button onClick={onDownload}
          className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors shrink-0">
          <Download className="h-3.5 w-3.5" /> Télécharger
        </button>
      ) : (
        <div className="inline-flex items-center gap-1.5 rounded-sm bg-foreground/5 px-4 py-2 font-dm-sans text-xs text-foreground/25 shrink-0">
          <Lock className="h-3.5 w-3.5" /> Non disponible
        </div>
      )}
    </div>
  );
}

// ── Download Modal ────────────────────────────────────────────────────────────

type DlForm = { nom: string; prenom: string; email: string; universite: string; niveau: string; numero_p: string };

type Phase = "form" | "waiting" | "done";

function DownloadModal({ fichier, onClose }: { fichier: Fichier; onClose: () => void }) {
  const [form, setForm] = useState<DlForm>({ nom: "", prenom: "", email: "", universite: "UGB", niveau: "L1", numero_p: "" });
  const [phase, setPhase] = useState<Phase>("form");
  const [countdown, setCountdown] = useState(WAIT_S);
  const [dlUrl, setDlUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isSupport = fichier.type === "support_cours";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    // Verify against class list if support_cours
    let typeAcces = "externe";
    if (form.numero_p.trim()) {
      const { data: match } = await supabase.from("cours_listes")
        .select("id")
        .eq("niveau", form.niveau)
        .eq("numero_p", form.numero_p.trim())
        .maybeSingle();
      if (match) typeAcces = "ugb";
    }
    // Insert record
    const { error } = await supabase.from("cours_telechargements").insert({
      cours_fichier_id: fichier.id,
      nom: form.nom, prenom: form.prenom, email: form.email,
      universite: form.universite, niveau: form.niveau,
      numero_p: form.numero_p.trim() || null,
      type_acces: typeAcces,
      approved_at: typeAcces === "ugb" ? new Date().toISOString() : null,
    });
    if (error) { toast.error("Erreur lors de l'enregistrement"); setSubmitting(false); return; }

    if (typeAcces === "ugb") {
      // Immediate download
      await triggerDownload();
    } else {
      // 60s countdown
      setPhase("waiting");
      setSubmitting(false);
      setCountdown(WAIT_S);
      timerRef.current = setInterval(() => {
        setCountdown((n) => {
          if (n <= 1) {
            clearInterval(timerRef.current!);
            triggerDownload();
            return 0;
          }
          return n - 1;
        });
      }, 1000);
    }
  }

  async function triggerDownload() {
    const { data, error } = await supabase.storage.from("cours-fichiers").createSignedUrl(fichier.fichier_path, 300);
    if (error || !data?.signedUrl) {
      toast.error("Impossible de générer le lien de téléchargement");
      setSubmitting(false);
      return;
    }
    setDlUrl(data.signedUrl);
    setPhase("done");
    setSubmitting(false);
    // Update approved_at
    supabase.from("cours_telechargements")
      .update({ approved_at: new Date().toISOString() })
      .eq("cours_fichier_id", fichier.id)
      .is("approved_at", null)
      .order("requested_at", { ascending: false })
      .limit(1)
      .then(() => {});
  }

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const info = FILE_LABELS[fichier.type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-sm bg-card border border-border p-8 shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <span className={`rounded-sm px-2 py-1 font-dm-sans text-[10px] font-semibold uppercase tracking-wider ${info.color}`}>{info.label}</span>
            <h3 className="mt-2 font-dm-serif text-xl text-foreground">{fichier.nom}</h3>
          </div>
          <button onClick={onClose} className="text-foreground/30 hover:text-foreground"><X className="h-5 w-5" /></button>
        </div>

        {/* Phase: form */}
        {phase === "form" && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <input className={inputCls} placeholder="Prénom *" required value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
              <input className={inputCls} placeholder="Nom *" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            </div>
            <input type="email" className={inputCls} placeholder="Email *" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className={inputCls} placeholder="Université / École *" required value={form.universite} onChange={(e) => setForm({ ...form, universite: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <select className={inputCls} required value={form.niveau} onChange={(e) => setForm({ ...form, niveau: e.target.value })}>
                <option value="">Niveau *</option>
                {NIVEAUX.map((n) => <option key={n}>{n}</option>)}
              </select>
              <div className="relative">
                <input className={inputCls} placeholder="Numéro étudiant" value={form.numero_p} onChange={(e) => setForm({ ...form, numero_p: e.target.value })} />
              </div>
            </div>
            {isSupport && (
              <p className="font-dm-sans text-[11px] text-foreground/40 leading-relaxed">
                Si vous êtes étudiant à l'UGB, indiquez votre numéro de P pour un accès immédiat. Sinon, un délai de {WAIT_S}s s'applique automatiquement.
              </p>
            )}
            {!isSupport && (
              <p className="font-dm-sans text-[11px] text-foreground/40 leading-relaxed">
                Le numéro étudiant est optionnel mais permet de vérifier votre accès instantanément.
              </p>
            )}
            <button type="submit" disabled={submitting}
              className="mt-1 w-full rounded-sm bg-primary py-3 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-50 transition-colors">
              {submitting ? "Vérification…" : "Accéder au fichier"}
            </button>
          </form>
        )}

        {/* Phase: waiting */}
        {phase === "waiting" && (
          <div className="flex flex-col items-center gap-6 py-4 text-center">
            <div className="relative flex items-center justify-center w-24 h-24">
              <svg className="absolute inset-0 -rotate-90 w-24 h-24">
                <circle cx="48" cy="48" r="40" className="fill-none stroke-foreground/8" strokeWidth="4" />
                <circle cx="48" cy="48" r="40" className="fill-none stroke-primary transition-all" strokeWidth="4"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (countdown / WAIT_S)}`}
                  strokeLinecap="round" />
              </svg>
              <span className="font-bebas text-4xl text-primary">{countdown}</span>
            </div>
            <div>
              <p className="font-dm-serif text-lg text-foreground">Accès en cours de validation</p>
              <p className="mt-1 font-dm-sans text-sm text-foreground/40">Votre téléchargement démarrera automatiquement dans {countdown} seconde{countdown !== 1 ? "s" : ""}.</p>
            </div>
          </div>
        )}

        {/* Phase: done */}
        {phase === "done" && dlUrl && (
          <div className="flex flex-col items-center gap-6 py-4 text-center">
            <div className="rounded-full bg-green-500/10 p-4">
              <CheckCircle2 className="h-10 w-10 text-green-400" />
            </div>
            <div>
              <p className="font-dm-serif text-xl text-foreground">Accès accordé</p>
              <p className="mt-1 font-dm-sans text-sm text-foreground/40">Votre fichier est prêt à être téléchargé.</p>
            </div>
            <a href={dlUrl} download={fichier.fichier_nom} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-sm bg-primary px-8 py-3 font-dm-sans text-sm font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors">
              <Download className="h-4 w-4" /> Télécharger
            </a>
            <p className="font-dm-sans text-[10px] text-foreground/25">Ce lien est valable 5 minutes.</p>
          </div>
        )}
      </div>
    </div>
  );
}
