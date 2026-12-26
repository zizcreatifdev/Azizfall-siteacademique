import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, ExternalLink } from "lucide-react";

type Collaborateur = {
  id: string;
  nom: string;
  role: string | null;
  institution: string | null;
  photo: string | null;
  lien: string | null;
  bio: string | null;
  is_public: boolean;
  ordre: number | null;
};

const ROLES = ["Co-chercheur", "Doctorant", "Post-doctorant", "Partenaire labo", "Professeur invité", "Étudiant", "Autre"];

const EMPTY: Omit<Collaborateur, "id"> = {
  nom: "", role: null, institution: null, photo: null, lien: null, bio: null, is_public: true, ordre: null,
};

export function CollaborateursSection() {
  const [items, setItems] = useState<Collaborateur[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Collaborateur | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Omit<Collaborateur, "id">>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase.from("collaborateurs").select("*").order("ordre", { ascending: true });
    if (err) { setError(err.message); setLoading(false); return; }
    setItems((data ?? []) as Collaborateur[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeForm(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openCreate() { setForm({ ...EMPTY, ordre: items.length }); setCreating(true); setEditing(null); }
  function openEdit(c: Collaborateur) { setForm({ nom: c.nom, role: c.role, institution: c.institution, photo: c.photo, lien: c.lien, bio: c.bio, is_public: c.is_public, ordre: c.ordre }); setEditing(c); setCreating(false); }
  function closeForm() { setEditing(null); setCreating(false); }

  async function save() {
    if (!form.nom.trim()) { toast.error("Nom requis"); return; }
    setSaving(true);
    const payload = {
      nom: form.nom.trim(),
      role: form.role || null,
      institution: form.institution?.trim() || null,
      photo: form.photo?.trim() || null,
      lien: form.lien?.trim() || null,
      bio: form.bio?.trim() || null,
      is_public: form.is_public,
      ordre: form.ordre ?? items.length,
    };
    if (editing) {
      const { error: err } = await supabase.from("collaborateurs").update(payload).eq("id", editing.id);
      if (err) toast.error("Erreur mise à jour");
      else { toast.success("Collaborateur mis à jour"); closeForm(); load(); }
    } else {
      const { error: err } = await supabase.from("collaborateurs").insert(payload);
      if (err) toast.error("Erreur création");
      else { toast.success("Collaborateur ajouté"); closeForm(); load(); }
    }
    setSaving(false);
  }

  async function del(c: Collaborateur) {
    if (!confirm(`Supprimer "${c.nom}" ?`)) return;
    const { error: err } = await supabase.from("collaborateurs").delete().eq("id", c.id);
    if (err) toast.error("Erreur suppression");
    else { toast.success("Supprimé"); load(); }
  }

  if (error) return (
    <div className="rounded-sm border border-red-500/20 bg-red-500/5 p-5">
      <p className="font-dm-sans text-sm font-semibold text-foreground mb-1">Erreur base de données</p>
      <p className="font-mono text-xs text-foreground/60 break-all mb-3">{error}</p>
      {error.includes("exist") && (
        <div className="rounded-sm bg-background border border-foreground/10 p-3 mb-3">
          <p className="font-dm-sans text-xs text-foreground/50 mb-2">Exécutez ce SQL dans <strong>Supabase → SQL Editor</strong> :</p>
          <pre className="font-mono text-[10px] text-foreground/70 whitespace-pre-wrap">{`CREATE TABLE IF NOT EXISTS public.collaborateurs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nom TEXT NOT NULL,
  role TEXT,
  institution TEXT,
  photo TEXT,
  lien TEXT,
  bio TEXT,
  is_public BOOLEAN DEFAULT true,
  ordre INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.collaborateurs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read" ON public.collaborateurs FOR SELECT USING (true);
CREATE POLICY "auth_all" ON public.collaborateurs FOR ALL USING (auth.role() = 'authenticated');
NOTIFY pgrst, 'reload schema';`}</pre>
        </div>
      )}
      <button onClick={load} className="font-dm-sans text-xs text-primary hover:underline">Réessayer</button>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <p className="font-dm-sans text-xs text-foreground/40">{items.length} collaborateur{items.length !== 1 ? "s" : ""}</p>
        <button onClick={openCreate}
          className="flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-primary/80 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Ajouter
        </button>
      </div>

      {/* Formulaire */}
      {(creating || editing) && (
        <div className="rounded-sm border border-primary/20 bg-foreground/[0.02] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-dm-sans text-sm font-semibold text-foreground">{editing ? "Modifier" : "Nouveau collaborateur"}</h3>
            <div className="flex items-center gap-3">
              <span className="font-dm-sans text-[10px] text-foreground/25">Échap pour annuler</span>
              <button onClick={closeForm} className="text-foreground/30 hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          </div>

          {/* Nom + rôle */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-3 mb-3">
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Nom *</label>
              <input autoFocus value={form.nom}
                onChange={(e) => setForm((f) => ({ ...f, nom: e.target.value }))}
                placeholder="Prénom Nom"
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Rôle</label>
              <select value={form.role ?? ""} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value || null }))}
                className="w-full rounded-sm border border-foreground/15 bg-background px-3 py-2 font-dm-sans text-sm text-foreground focus:border-primary focus:outline-none">
                <option value="">— Non précisé</option>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          {/* Institution + lien */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Institution</label>
              <input value={form.institution ?? ""} onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value || null }))}
                placeholder="Université, labo, école…"
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none" />
            </div>
            <div>
              <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Lien profil (URL)</label>
              <input value={form.lien ?? ""} onChange={(e) => setForm((f) => ({ ...f, lien: e.target.value || null }))}
                placeholder="https://…"
                className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none" />
            </div>
          </div>

          {/* Photo URL */}
          <div className="mb-3">
            <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Photo (URL)</label>
            <div className="flex gap-3 items-center">
              {form.photo && <img src={form.photo} alt="" className="h-10 w-10 rounded-full object-cover border border-foreground/10 shrink-0" />}
              <input value={form.photo ?? ""} onChange={(e) => setForm((f) => ({ ...f, photo: e.target.value || null }))}
                placeholder="https://… (jpg, webp)"
                className="flex-1 rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none" />
            </div>
          </div>

          {/* Bio */}
          <div className="mb-4">
            <label className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1 block">Bio courte <span className="normal-case tracking-normal">(optionnel)</span></label>
            <textarea rows={2} value={form.bio ?? ""} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value || null }))}
              placeholder="Une phrase sur cette personne…"
              className="w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none resize-none" />
          </div>

          {/* Visibilité */}
          <div className="flex items-center gap-3 mb-4">
            <button type="button" onClick={() => setForm((f) => ({ ...f, is_public: !f.is_public }))}
              className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${form.is_public ? "bg-primary" : "bg-foreground/20"}`}>
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${form.is_public ? "translate-x-4" : "translate-x-0"}`} />
            </button>
            <span className="font-dm-sans text-xs text-foreground/60">
              {form.is_public ? "Visible sur le site public" : "Privé"}
            </span>
          </div>

          <div className="flex gap-2">
            <button onClick={save} disabled={saving}
              className="rounded-sm bg-primary px-5 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-primary/80 transition-colors disabled:opacity-50">
              {saving ? "Enregistrement…" : editing ? "Mettre à jour" : "Ajouter"}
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
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-sm border border-foreground/8 animate-pulse bg-foreground/[0.03]" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-sm border border-dashed border-foreground/12 py-14 text-center">
          <p className="font-dm-sans text-sm text-foreground/30 mb-3">Aucun collaborateur.</p>
          {!creating && <button onClick={openCreate} className="font-dm-sans text-xs text-primary hover:underline">+ Ajouter le premier</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((c) => (
            <div key={c.id} className="group flex items-center gap-3 rounded-sm border border-foreground/8 px-4 py-3 hover:border-foreground/18 transition-colors">
              {/* Avatar */}
              {c.photo ? (
                <img src={c.photo} alt={c.nom} className="h-10 w-10 rounded-full object-cover border border-foreground/10 shrink-0" />
              ) : (
                <div className="h-10 w-10 rounded-full bg-foreground/8 flex items-center justify-center shrink-0">
                  <span className="font-bebas text-lg text-foreground/30 leading-none">{c.nom[0]}</span>
                </div>
              )}
              {/* Infos */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-dm-sans text-sm font-semibold text-foreground truncate">{c.nom}</p>
                  {!c.is_public && <span className="font-dm-sans text-[9px] uppercase tracking-widest bg-foreground/10 text-foreground/40 px-1.5 py-0.5 rounded-sm shrink-0">Privé</span>}
                </div>
                <p className="font-dm-sans text-xs text-foreground/40 truncate">
                  {[c.role, c.institution].filter(Boolean).join(" · ")}
                </p>
              </div>
              {/* Actions */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                {c.lien && <a href={c.lien} target="_blank" rel="noopener noreferrer" className="rounded-sm p-1.5 text-foreground/30 hover:text-foreground transition-colors"><ExternalLink className="h-3.5 w-3.5" /></a>}
                <button onClick={() => openEdit(c)} className="rounded-sm p-1.5 text-foreground/30 hover:text-foreground transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                <button onClick={() => del(c)} className="rounded-sm p-1.5 text-foreground/30 hover:text-primary transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
