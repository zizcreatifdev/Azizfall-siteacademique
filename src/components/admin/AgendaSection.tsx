import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, MapPin, ExternalLink, Clock, AlertTriangle } from "lucide-react";

type Event = {
  id: string;
  titre: string;
  description: string | null;
  date: string;
  heure_debut: string | null;
  heure_fin: string | null;
  type: string | null;
  lieu: string | null;
  lien: string | null;
  is_public: boolean;
};

const TYPES = [
  { value: "conference", label: "Conférence" },
  { value: "atelier", label: "Atelier / Workshop" },
  { value: "exposition", label: "Exposition" },
  { value: "cours", label: "Cours ouvert" },
  { value: "soutenance", label: "Soutenance" },
  { value: "autre", label: "Autre" },
];

const TYPE_COLORS: Record<string, string> = {
  conference: "bg-blue-500/15 text-blue-400",
  atelier: "bg-yellow-500/15 text-yellow-400",
  exposition: "bg-purple-500/15 text-purple-400",
  cours: "bg-green-500/15 text-green-400",
  soutenance: "bg-orange-500/15 text-orange-400",
  autre: "bg-foreground/10 text-foreground/50",
};

const EMPTY: Omit<Event, "id"> = {
  titre: "", description: null, date: "", heure_debut: null, heure_fin: null,
  type: "conference", lieu: null, lien: null, is_public: true,
};

function isPast(date: string | null | undefined) {
  if (!date) return false;
  return new Date(date) < new Date(new Date().toDateString());
}

function fmtDay(date: string) { return new Date(date).getDate().toString().padStart(2, "0"); }
function fmtMonth(date: string) { return new Date(date).toLocaleDateString("fr-FR", { month: "short" }).toUpperCase(); }


const LIEUX_FIXES = ["Dakar", "Saint-Louis", "En ligne"];

function parseLieu(lieu: string | null): { type: string; precision: string } {
  if (!lieu) return { type: "", precision: "" };
  if (lieu.startsWith("Étranger - ")) return { type: "etranger", precision: lieu.slice(11) };
  if (lieu === "Étranger") return { type: "etranger", precision: "" };
  if (LIEUX_FIXES.includes(lieu)) return { type: lieu, precision: "" };
  return { type: "etranger", precision: lieu };
}

function composeLieu(type: string, precision: string): string | null {
  if (!type) return null;
  if (type === "etranger") return precision ? `Étranger - ${precision}` : "Étranger";
  return type;
}

function dateOffset(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function AgendaSection() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Event | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Omit<Event, "id">>(EMPTY);
  const [lieuType, setLieuType] = useState("");
  const [lieuPrecision, setLieuPrecision] = useState("");
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("evenements")
      .select("*")
      .order("date", { ascending: false });
    if (err) { setError(err.message); setLoading(false); return; }
    setEvents((data ?? []) as Event[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Fermer avec Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeForm(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openCreate() {
    setForm({ ...EMPTY, date: new Date().toISOString().split("T")[0] });
    setLieuType(""); setLieuPrecision("");
    setCreating(true); setEditing(null);
  }
  function openEdit(e: Event) {
    const { type: lt, precision: lp } = parseLieu(e.lieu);
    setForm({ titre: e.titre, description: e.description, date: e.date, heure_debut: e.heure_debut, heure_fin: e.heure_fin, type: e.type, lieu: e.lieu, lien: e.lien, is_public: e.is_public ?? true });
    setLieuType(lt); setLieuPrecision(lp);
    setEditing(e); setCreating(false);
  }
  function closeForm() { setEditing(null); setCreating(false); }

  async function save() {
    if (!form.titre.trim() || !form.date) { toast.error("Titre et date requis"); return; }
    setSaving(true);
    const payload = {
      titre: form.titre.trim(),
      description: form.description || null,
      date: form.date,
      heure_debut: form.heure_debut || null,
      heure_fin: form.heure_fin || null,
      type: form.type || "autre",
      lieu: composeLieu(lieuType, lieuPrecision),
      lien: form.lien || null,
      is_public: form.is_public,
    };
    if (editing) {
      const { error: err } = await supabase.from("evenements").update(payload).eq("id", editing.id);
      if (err) toast.error("Erreur mise à jour");
      else { toast.success("Événement mis à jour"); closeForm(); load(); }
    } else {
      const { error: err } = await supabase.from("evenements").insert(payload);
      if (err) toast.error("Erreur création");
      else { toast.success("Événement créé"); closeForm(); load(); }
    }
    setSaving(false);
  }

  async function del(e: Event) {
    if (!confirm(`Supprimer "${e.titre}" ?`)) return;
    const { error: err } = await supabase.from("evenements").delete().eq("id", e.id);
    if (err) toast.error("Erreur suppression");
    else { toast.success("Supprimé"); load(); }
  }

  const upcoming = events.filter((e) => !isPast(e.date));
  const past = events.filter((e) => isPast(e.date));
  const displayed = tab === "upcoming" ? upcoming : past;

  if (error) {
    const needsMigration = error.includes("does not exist");
    return (
      <div className="rounded-sm border border-red-500/20 bg-red-500/5 p-5 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-dm-sans text-sm font-semibold text-foreground mb-1">Erreur base de données</p>
          <p className="font-mono text-xs text-foreground/60 break-all mb-3">{error}</p>
          {needsMigration && (
            <div className="mb-3 rounded-sm bg-background border border-foreground/10 p-3">
              <p className="font-dm-sans text-xs text-foreground/50 mb-2">Exécutez ce SQL dans <strong>Supabase → SQL Editor</strong> :</p>
              <pre className="font-mono text-[10px] text-foreground/70 whitespace-pre-wrap">{`ALTER TABLE public.evenements ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE public.evenements ADD COLUMN IF NOT EXISTS heure_debut TEXT;
ALTER TABLE public.evenements ADD COLUMN IF NOT EXISTS heure_fin TEXT;
ALTER TABLE public.evenements ADD COLUMN IF NOT EXISTS lieu TEXT;
ALTER TABLE public.evenements ADD COLUMN IF NOT EXISTS lien TEXT;
ALTER TABLE public.evenements ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'conference';
NOTIFY pgrst, 'reload schema';`}</pre>
            </div>
          )}
          <button onClick={load} className="font-dm-sans text-xs text-primary hover:underline">Réessayer</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-foreground/5 rounded-sm p-0.5">
          {(["upcoming", "past"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`font-dm-sans text-xs px-4 py-1.5 rounded-sm uppercase tracking-widest transition-colors ${tab === t ? "bg-background text-foreground shadow-sm" : "text-foreground/40 hover:text-foreground"}`}>
              {t === "upcoming" ? `À venir${upcoming.length > 0 ? ` · ${upcoming.length}` : ""}` : `Passés${past.length > 0 ? ` · ${past.length}` : ""}`}
            </button>
          ))}
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-primary/80 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouvel événement
        </button>
      </div>

      {/* Form inline */}
      {(creating || editing) && (
        <div className="rounded-sm border border-primary/20 bg-foreground/[0.02] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-dm-sans text-sm font-semibold text-foreground">
              {editing ? "Modifier" : "Nouvel événement"}
            </h3>
            <div className="flex items-center gap-3">
              <span className="font-dm-sans text-[10px] text-foreground/25">Échap pour annuler · Ctrl+Entrée pour sauver</span>
              <button onClick={closeForm} className="text-foreground/30 hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          </div>

          {/* Ligne 1 : titre + type */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-3 mb-3">
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Titre *</label>
              <input autoFocus value={form.titre}
                onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); }}
                placeholder="Titre de l'événement"
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Type</label>
              <select value={form.type ?? "conference"} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none">
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>

          {/* Ligne 2 : date + heures */}
          <div className="grid grid-cols-3 gap-3 mb-3">
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Date *</label>
              <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
              <div className="flex gap-1 mt-1.5">
                {([["Aujourd'hui", 0], ["Demain", 1], ["+1 sem.", 7]] as [string, number][]).map(([label, days]) => {
                  const val = dateOffset(days);
                  return (
                    <button key={label} type="button" onClick={() => setForm((f) => ({ ...f, date: val }))}
                      className={`font-dm-sans text-[10px] px-2 py-0.5 rounded-sm border transition-colors ${form.date === val ? "border-primary text-primary" : "border-foreground/15 text-foreground/40 hover:border-foreground/30 hover:text-foreground/70"}`}>
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Début</label>
              <input type="time" value={form.heure_debut ?? ""} onChange={(e) => setForm((f) => ({ ...f, heure_debut: e.target.value || null }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Fin</label>
              <input type="time" value={form.heure_fin ?? ""} onChange={(e) => setForm((f) => ({ ...f, heure_fin: e.target.value || null }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none" />
            </div>
          </div>

          {/* Ligne 3 : lieu + lien */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Lieu</label>
              <select value={lieuType} onChange={(e) => { setLieuType(e.target.value); if (e.target.value !== "etranger") setLieuPrecision(""); }}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none">
                <option value="">- Non précisé</option>
                <option value="Dakar">Dakar</option>
                <option value="Saint-Louis">Saint-Louis</option>
                <option value="En ligne">En ligne</option>
                <option value="etranger">Étranger (préciser)</option>
              </select>
              {lieuType === "etranger" && (
                <input value={lieuPrecision} onChange={(e) => setLieuPrecision(e.target.value)}
                  placeholder="Paris, Montréal, Bruxelles…" autoFocus
                  className="mt-1.5 w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none" />
              )}
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Lien (URL)</label>
              <input value={form.lien ?? ""} onChange={(e) => setForm((f) => ({ ...f, lien: e.target.value || null }))}
                placeholder="https://…"
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none" />
            </div>
          </div>

          {/* Description */}
          <div className="mb-4">
            <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Description <span className="normal-case tracking-normal">(optionnel)</span></label>
            <textarea rows={2} value={form.description ?? ""} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value || null }))}
              placeholder="Courte description…"
              className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none resize-none" />
          </div>

          {/* Visibilité publique */}
          <div className="flex items-center gap-3 mb-4">
            <button type="button"
              onClick={() => setForm((f) => ({ ...f, is_public: !f.is_public }))}
              className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${form.is_public ? "bg-primary" : "bg-foreground/20"}`}>
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${form.is_public ? "translate-x-4" : "translate-x-0"}`} />
            </button>
            <span className="font-dm-sans text-xs text-foreground/60">
              {form.is_public ? "Visible sur le site public" : "Privé - non visible publiquement"}
            </span>
          </div>

          <div className="flex gap-2">
            <button onClick={save} disabled={saving}
              className="rounded-sm bg-primary px-5 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-primary/80 transition-colors disabled:opacity-50">
              {saving ? "Enregistrement…" : editing ? "Mettre à jour" : "Créer"}
            </button>
            <button onClick={closeForm}
              className="rounded-sm border border-foreground/15 px-4 py-2 font-dm-sans text-xs uppercase tracking-widest text-foreground/40 hover:text-foreground transition-colors">
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Liste */}
      {loading ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-sm border border-foreground/8 animate-pulse bg-foreground/[0.03]" />)}
        </div>
      ) : displayed.length === 0 ? (
        <div className="rounded-sm border border-dashed border-foreground/12 py-14 text-center">
          <p className="font-dm-sans text-sm text-foreground/30 mb-3">
            {tab === "upcoming" ? "Aucun événement à venir." : "Aucun événement passé."}
          </p>
          {tab === "upcoming" && !creating && (
            <button onClick={openCreate} className="font-dm-sans text-xs text-primary hover:underline">
              + Créer le premier événement
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {displayed.map((e) => (
            <div key={e.id}
              className="group flex items-center gap-4 rounded-sm border border-foreground/8 px-4 py-3 hover:border-foreground/18 transition-colors">
              {/* Date */}
              <div className="flex flex-col items-center w-10 shrink-0 text-center">
                <span className="font-dm-sans text-[9px] uppercase tracking-wider text-primary">{fmtMonth(e.date)}</span>
                <span className="font-bebas text-3xl leading-none text-foreground">{fmtDay(e.date)}</span>
              </div>
              <div className="w-px h-8 bg-foreground/8 shrink-0" />
              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={`inline-block rounded-sm px-1.5 py-0.5 font-dm-sans text-[9px] uppercase tracking-widest font-semibold ${TYPE_COLORS[e.type ?? "autre"] ?? TYPE_COLORS.autre}`}>
                    {TYPES.find((t) => t.value === e.type)?.label ?? e.type}
                  </span>
                  {!e.is_public && (
                    <span className="inline-block rounded-sm px-1.5 py-0.5 font-dm-sans text-[9px] uppercase tracking-widest font-semibold bg-foreground/10 text-foreground/40">Privé</span>
                  )}
                </div>
                <p className="font-dm-serif text-sm text-foreground truncate">{e.titre}</p>
                <div className="flex gap-3 mt-0.5 flex-wrap">
                  {(e.heure_debut) && <span className="inline-flex items-center gap-1 font-dm-sans text-[10px] text-foreground/40"><Clock className="h-2.5 w-2.5" />{e.heure_debut}{e.heure_fin ? `–${e.heure_fin}` : ""}</span>}
                  {e.lieu && <span className="inline-flex items-center gap-1 font-dm-sans text-[10px] text-foreground/40"><MapPin className="h-2.5 w-2.5" />{e.lieu}</span>}
                  {e.lien && <a href={e.lien} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-dm-sans text-[10px] text-primary hover:underline"><ExternalLink className="h-2.5 w-2.5" />Lien</a>}
                </div>
              </div>
              {/* Actions - visibles au hover */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button onClick={() => openEdit(e)} title="Modifier"
                  className="rounded-sm p-2 text-foreground/40 hover:bg-foreground/8 hover:text-foreground transition-colors">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => del(e)} title="Supprimer"
                  className="rounded-sm p-2 text-foreground/40 hover:bg-red-500/10 hover:text-red-400 transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
