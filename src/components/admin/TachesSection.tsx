import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, X, Check, Calendar, ChevronDown } from "lucide-react";

type Statut = "a_faire" | "en_cours" | "termine";
type Priorite = "haute" | "normale" | "basse";
type Categorie = "Recherche" | "Enseignement" | "Admin" | "Autre";

type Tache = {
  id: string;
  titre: string;
  description: string | null;
  categorie: Categorie;
  priorite: Priorite;
  date_echeance: string | null;
  statut: Statut;
  created_at: string;
};

const STATUTS: { id: Statut; label: string; color: string; bg: string }[] = [
  { id: "a_faire",  label: "À faire",   color: "text-foreground/50",  bg: "bg-foreground/8 text-foreground/60" },
  { id: "en_cours", label: "En cours",  color: "text-amber-400",       bg: "bg-amber-500/15 text-amber-400" },
  { id: "termine",  label: "Terminé",   color: "text-green-400",       bg: "bg-green-500/15 text-green-400" },
];

const PRIORITES: { id: Priorite; label: string; dot: string; badge: string }[] = [
  { id: "haute",   label: "Haute",   dot: "bg-red-500",    badge: "bg-red-500/15 text-red-400" },
  { id: "normale", label: "Normale", dot: "bg-yellow-400", badge: "bg-yellow-400/15 text-yellow-400" },
  { id: "basse",   label: "Basse",   dot: "bg-foreground/20", badge: "bg-foreground/8 text-foreground/40" },
];

const CATEGORIES: { id: Categorie; color: string }[] = [
  { id: "Recherche",    color: "bg-blue-500/15 text-blue-400" },
  { id: "Enseignement", color: "bg-purple-500/15 text-purple-400" },
  { id: "Admin",        color: "bg-orange-500/15 text-orange-400" },
  { id: "Autre",        color: "bg-foreground/8 text-foreground/40" },
];

const SQL = `CREATE TABLE IF NOT EXISTS public.taches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  titre TEXT NOT NULL,
  description TEXT,
  categorie TEXT DEFAULT 'Autre',
  priorite TEXT DEFAULT 'normale',
  date_echeance DATE,
  statut TEXT DEFAULT 'a_faire',
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.taches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_all" ON public.taches
  FOR ALL USING (auth.role() = 'authenticated');
NOTIFY pgrst, 'reload schema';`;

const EMPTY: Omit<Tache, "id" | "created_at"> = {
  titre: "", description: "", categorie: "Recherche",
  priorite: "normale", date_echeance: null, statut: "a_faire",
};

function badge(cls: string, label: string) {
  return <span className={`inline-block rounded-sm px-2 py-0.5 font-dm-sans text-[10px] font-semibold uppercase tracking-wider ${cls}`}>{label}</span>;
}

export function TachesSection() {
  const [taches, setTaches] = useState<Tache[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [filterStatut, setFilterStatut] = useState<Statut | "all">("all");

  async function load() {
    const { data, error } = await supabase.from("taches").select("*").order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setTaches((data ?? []) as Tache[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    if (!form.titre.trim()) return;
    setSaving(true);
    const payload = {
      titre: form.titre.trim(),
      description: form.description?.trim() || null,
      categorie: form.categorie,
      priorite: form.priorite,
      date_echeance: form.date_echeance || null,
      statut: form.statut,
    };
    const { error } = editId
      ? await supabase.from("taches").update(payload).eq("id", editId)
      : await supabase.from("taches").insert(payload);
    if (error) toast.error(error.message);
    else { toast.success(editId ? "Tâche mise à jour" : "Tâche créée"); closeForm(); load(); }
    setSaving(false);
  }

  async function toggleStatut(t: Tache) {
    const next: Statut = t.statut === "termine" ? "a_faire" : t.statut === "a_faire" ? "en_cours" : "termine";
    await supabase.from("taches").update({ statut: next }).eq("id", t.id);
    setTaches((prev) => prev.map((x) => x.id === t.id ? { ...x, statut: next } : x));
  }

  async function del(id: string) {
    await supabase.from("taches").delete().eq("id", id);
    setTaches((prev) => prev.filter((t) => t.id !== id));
    toast.success("Tâche supprimée");
  }

  function openEdit(t: Tache) {
    setForm({ titre: t.titre, description: t.description ?? "", categorie: t.categorie, priorite: t.priorite, date_echeance: t.date_echeance, statut: t.statut });
    setEditId(t.id);
    setShowForm(true);
  }

  function closeForm() { setShowForm(false); setEditId(null); setForm({ ...EMPTY }); }

  const prio = (id: Priorite) => PRIORITES.find((p) => p.id === id)!;
  const stat = (id: Statut) => STATUTS.find((s) => s.id === id)!;
  const catColor = (id: Categorie) => CATEGORIES.find((c) => c.id === id)?.color ?? "";

  const filtered = filterStatut === "all" ? taches : taches.filter((t) => t.statut === filterStatut);
  const counts = { a_faire: taches.filter((t) => t.statut === "a_faire").length, en_cours: taches.filter((t) => t.statut === "en_cours").length, termine: taches.filter((t) => t.statut === "termine").length };

  const inputCls = "rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none w-full";

  if (loading) return <div className="h-24 animate-pulse rounded-sm bg-foreground/5" />;

  if (error && error.includes("does not exist")) return (
    <div className="rounded-sm border border-red-500/20 bg-red-500/5 p-5">
      <p className="font-dm-sans text-sm font-semibold text-red-400 mb-2">Table manquante</p>
      <p className="font-dm-sans text-xs text-foreground/50 mb-3">Exécutez ce SQL dans Supabase → SQL Editor :</p>
      <pre className="font-mono text-[10px] text-primary/80 bg-primary/5 rounded-sm p-3 overflow-x-auto whitespace-pre-wrap">{SQL}</pre>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {STATUTS.map((s) => (
          <button key={s.id} onClick={() => setFilterStatut(filterStatut === s.id ? "all" : s.id)}
            className={`rounded-sm border p-4 text-left transition-colors ${filterStatut === s.id ? "border-primary/40 bg-primary/5" : "border-foreground/10 hover:border-foreground/20"}`}>
            <p className={`font-bebas text-3xl ${s.color}`}>{counts[s.id]}</p>
            <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mt-0.5">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="font-dm-sans text-xs text-foreground/40">
          {filterStatut === "all" ? `${taches.length} tâche${taches.length !== 1 ? "s" : ""}` : `${filtered.length} - ${stat(filterStatut as Statut).label}`}
          {filterStatut !== "all" && <button onClick={() => setFilterStatut("all")} className="ml-2 text-primary hover:underline">Tout voir</button>}
        </p>
        <button onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouvelle tâche
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="rounded-sm border border-foreground/15 bg-foreground/[0.02] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-1">
            <p className="font-dm-sans text-xs font-semibold uppercase tracking-wider text-foreground/50">{editId ? "Modifier" : "Nouvelle tâche"}</p>
            <button onClick={closeForm}><X className="h-4 w-4 text-foreground/30 hover:text-foreground" /></button>
          </div>
          <input className={inputCls} placeholder="Titre de la tâche *" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} autoFocus />
          <textarea className={inputCls} rows={2} placeholder="Description (optionnel)" value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/35 mb-1 block">Catégorie</label>
              <select className={inputCls} value={form.categorie} onChange={(e) => setForm({ ...form, categorie: e.target.value as Categorie })}>
                {CATEGORIES.map((c) => <option key={c.id}>{c.id}</option>)}
              </select>
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/35 mb-1 block">Priorité</label>
              <select className={inputCls} value={form.priorite} onChange={(e) => setForm({ ...form, priorite: e.target.value as Priorite })}>
                {PRIORITES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/35 mb-1 block">Statut</label>
              <select className={inputCls} value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value as Statut })}>
                {STATUTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/35 mb-1 block">Échéance</label>
              <input type="date" className={inputCls} value={form.date_echeance ?? ""} onChange={(e) => setForm({ ...form, date_echeance: e.target.value || null })} />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={closeForm} className="px-4 py-2 font-dm-sans text-xs text-foreground/40 hover:text-foreground">Annuler</button>
            <button onClick={save} disabled={saving || !form.titre.trim()}
              className="rounded-sm bg-primary px-5 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-40 transition-colors">
              {saving ? "…" : editId ? "Mettre à jour" : "Créer"}
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-sm border border-dashed border-foreground/10 py-12 text-center">
          <p className="font-dm-sans text-sm text-foreground/30">Aucune tâche</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((t) => {
            const p = prio(t.priorite);
            const s = stat(t.statut);
            const isTermine = t.statut === "termine";
            const isLate = t.date_echeance && !isTermine && new Date(t.date_echeance) < new Date();
            return (
              <div key={t.id} className={`group flex items-start gap-4 rounded-sm border px-4 py-3.5 transition-colors ${isTermine ? "border-foreground/8 opacity-60" : "border-foreground/12 hover:border-foreground/20"}`}>
                {/* Checkbox */}
                <button onClick={() => toggleStatut(t)}
                  className={`mt-0.5 h-5 w-5 shrink-0 rounded-sm border-2 flex items-center justify-center transition-colors ${isTermine ? "border-green-500 bg-green-500/20" : t.statut === "en_cours" ? "border-amber-400 bg-amber-400/10" : "border-foreground/20 hover:border-primary"}`}>
                  {isTermine && <Check className="h-3 w-3 text-green-400" />}
                  {t.statut === "en_cours" && <div className="h-2 w-2 rounded-sm bg-amber-400" />}
                </button>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-dm-sans text-sm font-medium ${isTermine ? "line-through text-foreground/30" : "text-foreground"}`}>{t.titre}</span>
                    <span className={`h-2 w-2 rounded-full shrink-0 ${p.dot}`} title={p.label} />
                    {badge(catColor(t.categorie), t.categorie)}
                    {badge(s.bg, s.label)}
                    {isLate && badge("bg-red-500/15 text-red-400", "En retard")}
                  </div>
                  {t.description && <p className="font-dm-sans text-xs text-foreground/40 mt-1 truncate">{t.description}</p>}
                  {t.date_echeance && (
                    <div className={`inline-flex items-center gap-1 mt-1.5 font-dm-sans text-[10px] ${isLate ? "text-red-400" : "text-foreground/35"}`}>
                      <Calendar className="h-3 w-3" />
                      {new Date(t.date_echeance).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button onClick={() => openEdit(t)} className="rounded-sm p-1.5 text-foreground/30 hover:text-foreground hover:bg-foreground/5">
                    <ChevronDown className="h-3.5 w-3.5 -rotate-90" />
                  </button>
                  <button onClick={() => del(t.id)} className="rounded-sm p-1.5 text-foreground/30 hover:text-red-400 hover:bg-red-500/5">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
