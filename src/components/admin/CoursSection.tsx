import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, Upload, Lock, Unlock, Users, X, FileText, Zap } from "lucide-react";
import { toast } from "sonner";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

// ── Types ────────────────────────────────────────────────────────────────────

type Cours = { id: string; titre: string; description: string | null; niveau: string | null; duree: string | null; image_url: string | null; ordre: number | null };
type FichierType = "support_cours" | "exercice_application" | "exercice_perfectionnement" | "projet";
type Fichier = { id: string; cours_id: string; nom: string; type: FichierType; fichier_path: string; fichier_nom: string; taille_bytes: number | null; disponible_depuis: string | null; created_at: string };
type ListeEtudiant = { id: string; niveau: string; numero_p: string; nom: string | null };
type Telechargement = { id: string; cours_fichier_id: string; nom: string | null; prenom: string | null; email: string | null; universite: string | null; niveau: string | null; numero_p: string | null; type_acces: string; requested_at: string };

// ── Constants ─────────────────────────────────────────────────────────────────

const NIVEAUX_COURS = ["Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2"];
const NIVEAUX_LISTE = ["L1", "L2", "L3", "M1", "M2"];

const TYPES_FICHIER: { id: FichierType; label: string; color: string }[] = [
  { id: "support_cours",              label: "Support de cours",           color: "bg-blue-500/15 text-blue-400" },
  { id: "exercice_application",       label: "Exercices d'application",    color: "bg-amber-500/15 text-amber-400" },
  { id: "exercice_perfectionnement",  label: "Exercices de perfectionnement", color: "bg-purple-500/15 text-purple-400" },
  { id: "projet",                     label: "Projet",                     color: "bg-green-500/15 text-green-400" },
];

const BUCKET = "cours-fichiers";
const DUREE_ACCES_H = 72;

const SQL = `-- Exécuter dans Supabase → SQL Editor
CREATE TABLE IF NOT EXISTS public.cours_fichiers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cours_id UUID REFERENCES public.cours(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  type TEXT NOT NULL,
  fichier_path TEXT NOT NULL,
  fichier_nom TEXT NOT NULL,
  taille_bytes BIGINT,
  disponible_depuis TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.cours_fichiers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_manage_cf" ON public.cours_fichiers FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "public_read_cf" ON public.cours_fichiers FOR SELECT USING (true);

CREATE TABLE IF NOT EXISTS public.cours_listes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  niveau TEXT NOT NULL,
  numero_p TEXT NOT NULL,
  nom TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (niveau, numero_p)
);
ALTER TABLE public.cours_listes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_manage_cl" ON public.cours_listes FOR ALL USING (auth.role() = 'authenticated');

CREATE TABLE IF NOT EXISTS public.cours_telechargements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cours_fichier_id UUID REFERENCES public.cours_fichiers(id) ON DELETE CASCADE,
  nom TEXT, prenom TEXT, email TEXT, universite TEXT,
  niveau TEXT, numero_p TEXT,
  type_acces TEXT DEFAULT 'externe',
  requested_at TIMESTAMPTZ DEFAULT now(),
  approved_at TIMESTAMPTZ
);
ALTER TABLE public.cours_telechargements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_read_ct" ON public.cours_telechargements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "public_insert_ct" ON public.cours_telechargements FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update_ct" ON public.cours_telechargements FOR UPDATE USING (true);
NOTIFY pgrst, 'reload schema';

-- Créer aussi le bucket Storage dans Supabase → Storage → New bucket
-- Nom : cours-fichiers  |  Public : NON (privé)`;

const inputCls = "rounded-sm border border-foreground/15 bg-transparent px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none w-full";

// ── Helpers ───────────────────────────────────────────────────────────────────

function typeInfo(type: FichierType) { return TYPES_FICHIER.find((t) => t.id === type) ?? TYPES_FICHIER[0]; }

function fichierStatut(f: Fichier): "locked" | "active" | "expired" {
  if (f.type !== "support_cours") return "active";
  if (!f.disponible_depuis) return "locked";
  const depuis = new Date(f.disponible_depuis);
  const expire = new Date(depuis.getTime() + DUREE_ACCES_H * 3600 * 1000);
  if (new Date() > expire) return "expired";
  return "active";
}

function remainingHours(f: Fichier): number {
  if (!f.disponible_depuis) return 0;
  const expire = new Date(new Date(f.disponible_depuis).getTime() + DUREE_ACCES_H * 3600 * 1000);
  return Math.max(0, Math.ceil((expire.getTime() - Date.now()) / 3600000));
}

function formatBytes(b: number | null) {
  if (!b) return "";
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} Ko`;
  return `${(b / 1024 / 1024).toFixed(1)} Mo`;
}

// ── Main Component ────────────────────────────────────────────────────────────

export function CoursSection() {
  const [tab, setTab] = useState<"modules" | "listes" | "telechargements">("modules");
  const [sqlNeeded, setSqlNeeded] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      {sqlNeeded && (
        <div className="rounded-sm border border-red-500/20 bg-red-500/5 p-5">
          <p className="font-dm-sans text-sm font-semibold text-red-400 mb-2">Migrations SQL requises</p>
          <pre className="font-mono text-[10px] text-primary/80 bg-primary/5 rounded-sm p-3 overflow-x-auto whitespace-pre-wrap">{SQL}</pre>
        </div>
      )}
      {/* Tabs */}
      <div className="flex gap-1 border-b border-foreground/10 pb-0">
        {([["modules", "Modules"], ["listes", "Listes de classe"], ["telechargements", "Téléchargements"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest transition-colors border-b-2 -mb-px ${tab === id ? "border-primary text-primary" : "border-transparent text-foreground/40 hover:text-foreground"}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === "modules" && <ModulesTab onSqlError={() => setSqlNeeded(true)} />}
      {tab === "listes" && <ListesTab onSqlError={() => setSqlNeeded(true)} />}
      {tab === "telechargements" && <TelechargTab onSqlError={() => setSqlNeeded(true)} />}
    </div>
  );
}

// ── Modules Tab ───────────────────────────────────────────────────────────────

function ModulesTab({ onSqlError }: { onSqlError: () => void }) {
  const [cours, setCours] = useState<Cours[]>([]);
  const [fichiers, setFichiers] = useState<Fichier[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [modalCours, setModalCours] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formC, setFormC] = useState({ titre: "", niveau: "", duree: "", image_url: "", description: null as string | null });
  const [saving, setSaving] = useState(false);
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  async function fetchAll() {
    const [c, f] = await Promise.all([
      supabase.from("cours").select("*").order("ordre", { ascending: true }),
      supabase.from("cours_fichiers").select("*").order("created_at", { ascending: false }),
    ]);
    if (c.data) setCours(c.data as Cours[]);
    if (f.error?.message.includes("does not exist")) { onSqlError(); }
    if (f.data) setFichiers(f.data as Fichier[]);
    setLoading(false);
  }
  useEffect(() => { fetchAll(); }, []);

  async function saveCours(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const payload = { titre: formC.titre, niveau: formC.niveau || null, duree: formC.duree || null, image_url: formC.image_url || null, description: formC.description };
    const { error } = editId
      ? await supabase.from("cours").update(payload).eq("id", editId)
      : await supabase.from("cours").insert({ ...payload, ordre: cours.length });
    if (error) toast.error(error.message); else { toast.success(editId ? "Cours mis à jour" : "Cours créé"); setModalCours(false); fetchAll(); }
    setSaving(false);
  }

  async function delCours(id: string) {
    if (!confirm("Supprimer ce module et tous ses fichiers ?")) return;
    await supabase.from("cours").delete().eq("id", id);
    fetchAll(); toast.success("Cours supprimé");
  }

  async function uploadFichier(coursId: string, file: File, type: FichierType, nom: string) {
    setUploadingFor(coursId);
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["pdf", "zip"].includes(ext)) { toast.error("Format non supporté (PDF ou ZIP uniquement)"); setUploadingFor(null); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error("Fichier trop volumineux (max 50 Mo)"); setUploadingFor(null); return; }
    const safeName = file.name
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-");
    const path = `${coursId}/${Date.now()}-${safeName}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file);
    if (upErr) { toast.error("Erreur upload : " + upErr.message); setUploadingFor(null); return; }
    const { error: dbErr } = await supabase.from("cours_fichiers").insert({ cours_id: coursId, nom: nom || file.name, type, fichier_path: path, fichier_nom: file.name, taille_bytes: file.size });
    if (dbErr) toast.error(dbErr.message); else { toast.success("Fichier ajouté"); fetchAll(); }
    setUploadingFor(null);
  }

  async function delFichier(f: Fichier) {
    await supabase.storage.from(BUCKET).remove([f.fichier_path]);
    await supabase.from("cours_fichiers").delete().eq("id", f.id);
    setFichiers((p) => p.filter((x) => x.id !== f.id));
    toast.success("Fichier supprimé");
  }

  async function toggleDisponible(f: Fichier) {
    const statut = fichierStatut(f);
    const val = statut === "locked" || statut === "expired" ? new Date().toISOString() : null;
    const { error } = await supabase.from("cours_fichiers").update({ disponible_depuis: val }).eq("id", f.id);
    if (error) toast.error(error.message);
    else { toast.success(val ? "Support disponible pour 72h" : "Support verrouillé"); fetchAll(); }
  }

  if (loading) return <div className="flex flex-col gap-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-14 rounded-sm" />)}</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="font-dm-sans text-xs text-foreground/40">{cours.length} module{cours.length !== 1 ? "s" : ""}</p>
        <button onClick={() => { setFormC({ titre: "", niveau: "", duree: "", image_url: "", description: null }); setEditId(null); setModalCours(true); }}
          className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouveau module
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {cours.map((c) => {
          const isOpen = expanded === c.id;
          const fics = fichiers.filter((f) => f.cours_id === c.id);
          return (
            <div key={c.id} className="rounded-sm border border-foreground/10">
              <div className="flex items-center gap-3 p-4 cursor-pointer select-none" onClick={() => setExpanded(isOpen ? null : c.id)}>
                {isOpen ? <ChevronDown className="h-4 w-4 text-foreground/30 shrink-0" /> : <ChevronRight className="h-4 w-4 text-foreground/30 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="font-dm-serif text-base text-foreground truncate">{c.titre}</p>
                  <p className="font-dm-sans text-xs text-foreground/40">{[c.niveau, c.duree, `${fics.length} fichier${fics.length !== 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => { setFormC({ titre: c.titre, niveau: c.niveau ?? "", duree: c.duree ?? "", image_url: c.image_url ?? "", description: c.description }); setEditId(c.id); setModalCours(true); }}
                    className="rounded-sm p-1.5 text-foreground/30 hover:text-foreground hover:bg-foreground/5">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => delCours(c.id)} className="rounded-sm p-1.5 text-foreground/30 hover:text-red-400 hover:bg-red-500/5">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-foreground/10 p-4 flex flex-col gap-4">
                  {/* File list */}
                  {fics.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      {fics.map((f) => {
                        const statut = fichierStatut(f);
                        const ti = typeInfo(f.type as FichierType);
                        return (
                          <div key={f.id} className="flex items-center gap-3 rounded-sm border border-foreground/8 px-3 py-2.5">
                            <FileText className="h-4 w-4 text-foreground/30 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="font-dm-sans text-sm text-foreground truncate">{f.nom}</p>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                <span className={`rounded-sm px-1.5 py-0.5 font-dm-sans text-[10px] font-semibold uppercase tracking-wider ${ti.color}`}>{ti.label}</span>
                                {f.taille_bytes && <span className="font-dm-sans text-[10px] text-foreground/30">{formatBytes(f.taille_bytes)}</span>}
                                {f.type === "support_cours" && (
                                  <span className={`font-dm-sans text-[10px] font-semibold ${statut === "active" ? "text-green-400" : statut === "expired" ? "text-red-400" : "text-foreground/30"}`}>
                                    {statut === "active" ? `Actif - ${remainingHours(f)}h restantes` : statut === "expired" ? "Expiré" : "Verrouillé"}
                                  </span>
                                )}
                              </div>
                            </div>
                            {f.type === "support_cours" && (
                              <button onClick={() => toggleDisponible(f)}
                                className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-dm-sans text-[10px] font-semibold uppercase tracking-wider transition-colors shrink-0 ${statut === "active" ? "bg-green-500/15 text-green-400 hover:bg-red-500/15 hover:text-red-400" : "bg-foreground/8 text-foreground/40 hover:bg-green-500/15 hover:text-green-400"}`}>
                                {statut === "active" ? <><Unlock className="h-3 w-3" /> Actif</> : <><Lock className="h-3 w-3" /> Activer 72h</>}
                              </button>
                            )}
                            <button onClick={() => delFichier(f)} className="rounded-sm p-1.5 text-foreground/30 hover:text-red-400 hover:bg-red-500/5 shrink-0">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Upload form */}
                  <UploadForm coursId={c.id} uploading={uploadingFor === c.id} onUpload={uploadFichier} />
                </div>
              )}
            </div>
          );
        })}
        {cours.length === 0 && <p className="py-12 text-center font-dm-sans text-sm text-foreground/30">Aucun module. Créez-en un.</p>}
      </div>

      {/* Modal cours */}
      {modalCours && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-sm bg-card border border-border p-8 shadow-xl my-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-dm-serif text-2xl text-foreground">{editId ? "Modifier le module" : "Nouveau module"}</h3>
              <button onClick={() => setModalCours(false)}><X className="h-5 w-5 text-foreground/40" /></button>
            </div>
            <form onSubmit={saveCours} className="flex flex-col gap-4">
              <input className={inputCls} required placeholder="Titre *" value={formC.titre} onChange={(e) => setFormC({ ...formC, titre: e.target.value })} />
              <select className={inputCls} value={formC.niveau} onChange={(e) => setFormC({ ...formC, niveau: e.target.value })}>
                <option value="">Niveau (optionnel)</option>
                {NIVEAUX_COURS.map((n) => <option key={n}>{n}</option>)}
              </select>
              <input className={inputCls} placeholder="Durée (ex: 30h)" value={formC.duree} onChange={(e) => setFormC({ ...formC, duree: e.target.value })} />
              <input className={inputCls} placeholder="URL image (optionnel)" value={formC.image_url} onChange={(e) => setFormC({ ...formC, image_url: e.target.value })} />
              <Suspense fallback={<Skeleton className="h-32 rounded-sm" />}>
                <RichTextEditor content={formC.description ?? ""} onChange={(html) => setFormC({ ...formC, description: html || null })} />
              </Suspense>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-50 transition-colors">
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button type="button" onClick={() => setModalCours(false)} className="rounded-sm border border-foreground/15 px-6 py-2.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Upload Form ───────────────────────────────────────────────────────────────

function UploadForm({ coursId, uploading, onUpload }: {
  coursId: string;
  uploading: boolean;
  onUpload: (id: string, file: File, type: FichierType, nom: string) => void;
}) {
  const [type, setType] = useState<FichierType>("support_cours");
  const [nom, setNom] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) { setFile(f); if (!nom) setNom(f.name.replace(/\.[^.]+$/, "")); }
  }

  function submit() {
    if (!file) return;
    onUpload(coursId, file, type, nom || file.name);
    setFile(null); setNom(""); if (ref.current) ref.current.value = "";
  }

  return (
    <div className="rounded-sm border border-dashed border-foreground/15 p-4 flex flex-col gap-3">
      <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30">Ajouter un fichier</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select className={inputCls} value={type} onChange={(e) => setType(e.target.value as FichierType)}>
          {TYPES_FICHIER.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <input className={inputCls} placeholder="Nom affiché (optionnel)" value={nom} onChange={(e) => setNom(e.target.value)} />
      </div>
      <div className="flex items-center gap-3">
        <label className="flex-1 flex items-center gap-2 cursor-pointer rounded-sm border border-foreground/15 px-3 py-2 hover:border-foreground/30 transition-colors">
          <Upload className="h-4 w-4 text-foreground/40 shrink-0" />
          <span className="font-dm-sans text-sm text-foreground/50 truncate">{file ? file.name : "Choisir PDF ou ZIP (max 50 Mo)"}</span>
          <input ref={ref} type="file" accept=".pdf,.zip" onChange={handleFile} className="hidden" />
        </label>
        <button onClick={submit} disabled={!file || uploading}
          className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-40 transition-colors shrink-0">
          {uploading ? <><Zap className="h-3.5 w-3.5 animate-pulse" /> Upload…</> : <><Upload className="h-3.5 w-3.5" /> Uploader</>}
        </button>
      </div>
    </div>
  );
}

// ── Listes de classe Tab ──────────────────────────────────────────────────────

function ListesTab({ onSqlError }: { onSqlError: () => void }) {
  const [listes, setListes] = useState<ListeEtudiant[]>([]);
  const [loading, setLoading] = useState(true);
  const [niveau, setNiveau] = useState("L1");
  const [form, setForm] = useState({ numero_p: "", nom: "" });
  const [saving, setSaving] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const csvRef = useRef<HTMLInputElement>(null);

  async function load() {
    const { data, error } = await supabase.from("cours_listes").select("*").order("niveau").order("nom");
    if (error?.message.includes("does not exist")) { onSqlError(); return; }
    if (data) setListes(data as ListeEtudiant[]);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function add() {
    if (!form.numero_p.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("cours_listes").insert({ niveau, numero_p: form.numero_p.trim(), nom: form.nom.trim() || null });
    if (error) toast.error(error.message.includes("unique") ? "Ce numéro existe déjà pour ce niveau" : error.message);
    else { toast.success("Étudiant ajouté"); setForm({ numero_p: "", nom: "" }); load(); }
    setSaving(false);
  }

  async function importCsv() {
    if (!csvFile) return;
    const text = await csvFile.text();
    const rows = text.split("\n").map((r) => r.split(/[,;]/).map((c) => c.trim())).filter((r) => r.length >= 1 && r[0]);
    const inserts = rows.map((r) => ({ niveau, numero_p: r[0], nom: r[1] ?? null }));
    const { error } = await supabase.from("cours_listes").upsert(inserts, { onConflict: "niveau,numero_p" });
    if (error) toast.error(error.message);
    else { toast.success(`${inserts.length} étudiants importés`); setCsvFile(null); if (csvRef.current) csvRef.current.value = ""; load(); }
  }

  async function del(id: string) {
    await supabase.from("cours_listes").delete().eq("id", id);
    setListes((p) => p.filter((x) => x.id !== id));
  }

  const parNiveau = NIVEAUX_LISTE.map((n) => ({ niveau: n, etudiants: listes.filter((l) => l.niveau === n) }));

  if (loading) return <div className="h-24 animate-pulse rounded-sm bg-foreground/5" />;

  return (
    <div className="flex flex-col gap-6">
      {/* Add student */}
      <div className="rounded-sm border border-foreground/15 p-5 flex flex-col gap-4">
        <p className="font-dm-sans text-xs font-semibold uppercase tracking-wider text-foreground/40">Ajouter un étudiant</p>
        <div className="flex gap-2 flex-wrap">
          <select className={`${inputCls} w-24`} value={niveau} onChange={(e) => setNiveau(e.target.value)}>
            {NIVEAUX_LISTE.map((n) => <option key={n}>{n}</option>)}
          </select>
          <input className={`${inputCls} flex-1 min-w-32`} placeholder="Numéro de P *" value={form.numero_p} onChange={(e) => setForm({ ...form, numero_p: e.target.value })} />
          <input className={`${inputCls} flex-1 min-w-32`} placeholder="Nom (optionnel)" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
          <button onClick={add} disabled={saving || !form.numero_p.trim()}
            className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-40 transition-colors shrink-0">
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* CSV import */}
        <div className="border-t border-foreground/8 pt-3 flex items-center gap-3">
          <span className="font-dm-sans text-[10px] text-foreground/30 uppercase tracking-wider shrink-0">Import CSV</span>
          <label className="flex-1 flex items-center gap-2 cursor-pointer rounded-sm border border-dashed border-foreground/15 px-3 py-1.5 hover:border-foreground/30">
            <Upload className="h-3.5 w-3.5 text-foreground/30 shrink-0" />
            <span className="font-dm-sans text-xs text-foreground/40 truncate">{csvFile ? csvFile.name : "numéroP,Nom (une ligne par étudiant)"}</span>
            <input ref={csvRef} type="file" accept=".csv,.txt" onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)} className="hidden" />
          </label>
          <select className="rounded-sm border border-foreground/15 bg-transparent px-2 py-1.5 font-dm-sans text-xs text-foreground/50 focus:outline-none" value={niveau} onChange={(e) => setNiveau(e.target.value)}>
            {NIVEAUX_LISTE.map((n) => <option key={n}>{n}</option>)}
          </select>
          <button onClick={importCsv} disabled={!csvFile}
            className="rounded-sm bg-foreground/8 px-3 py-1.5 font-dm-sans text-xs font-semibold text-foreground/50 hover:bg-primary hover:text-white disabled:opacity-40 transition-colors shrink-0">
            Importer
          </button>
        </div>
      </div>

      {/* Lists per niveau */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {parNiveau.map(({ niveau: n, etudiants }) => (
          <div key={n} className="rounded-sm border border-foreground/10 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-foreground/[0.02] border-b border-foreground/8">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <span className="font-dm-sans text-xs font-semibold uppercase tracking-wider text-foreground">{n}</span>
              </div>
              <span className="font-bebas text-lg text-primary">{etudiants.length}</span>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {etudiants.length === 0 ? (
                <p className="px-4 py-3 font-dm-sans text-xs text-foreground/25">Aucun étudiant</p>
              ) : etudiants.map((e) => (
                <div key={e.id} className="flex items-center gap-2 px-4 py-2 hover:bg-foreground/3 group">
                  <span className="font-mono text-xs text-primary shrink-0">{e.numero_p}</span>
                  <span className="flex-1 font-dm-sans text-xs text-foreground/60 truncate">{e.nom ?? "-"}</span>
                  <button onClick={() => del(e.id)} className="opacity-0 group-hover:opacity-100 text-foreground/20 hover:text-red-400 transition-all">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Téléchargements Tab ───────────────────────────────────────────────────────

function TelechargTab({ onSqlError }: { onSqlError: () => void }) {
  const [data, setData] = useState<Telechargement[]>([]);
  const [loading, setLoading] = useState(true);
  const [fichiers, setFichiers] = useState<Record<string, string>>({});

  useEffect(() => {
    supabase.from("cours_telechargements").select("*").order("requested_at", { ascending: false }).limit(200).then(({ data: d, error }) => {
      if (error?.message.includes("does not exist")) { onSqlError(); return; }
      if (d) setData(d as Telechargement[]);
      setLoading(false);
    });
    supabase.from("cours_fichiers").select("id,nom").then(({ data: f }) => {
      if (f) setFichiers(Object.fromEntries(f.map((x: { id: string; nom: string }) => [x.id, x.nom])));
    });
  }, []);

  if (loading) return <div className="h-24 animate-pulse rounded-sm bg-foreground/5" />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="font-dm-sans text-xs text-foreground/40">{data.length} téléchargement{data.length !== 1 ? "s" : ""}</p>
      </div>
      {data.length === 0 ? (
        <div className="rounded-sm border border-dashed border-foreground/10 py-12 text-center">
          <p className="font-dm-sans text-sm text-foreground/30">Aucun téléchargement enregistré</p>
        </div>
      ) : (
        <div className="rounded-sm border border-foreground/10 overflow-hidden">
          <table className="w-full">
            <thead className="bg-foreground/[0.02] border-b border-foreground/10">
              <tr>{["Fichier", "Nom & Prénom", "Email", "Université", "Niveau", "N° P", "Type", "Date"].map((h) => (
                <th key={h} className="px-3 py-2.5 text-left font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {data.map((t, i) => (
                <tr key={t.id} className={`border-t border-foreground/5 ${i % 2 === 0 ? "" : "bg-foreground/[0.01]"}`}>
                  <td className="px-3 py-2.5 font-dm-sans text-xs text-foreground/70 truncate max-w-[140px]">{fichiers[t.cours_fichier_id] ?? "-"}</td>
                  <td className="px-3 py-2.5 font-dm-sans text-xs text-foreground">{[t.nom, t.prenom].filter(Boolean).join(" ") || "-"}</td>
                  <td className="px-3 py-2.5 font-dm-sans text-xs text-foreground/60">{t.email ?? "-"}</td>
                  <td className="px-3 py-2.5 font-dm-sans text-xs text-foreground/60 truncate max-w-[120px]">{t.universite ?? "-"}</td>
                  <td className="px-3 py-2.5 font-dm-sans text-xs text-foreground/60">{t.niveau ?? "-"}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-primary">{t.numero_p ?? "-"}</td>
                  <td className="px-3 py-2.5">
                    <span className={`rounded-sm px-1.5 py-0.5 font-dm-sans text-[10px] font-semibold uppercase ${t.type_acces === "ugb" ? "bg-blue-500/15 text-blue-400" : "bg-foreground/8 text-foreground/40"}`}>
                      {t.type_acces === "ugb" ? "UGB" : "Externe"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-dm-sans text-[10px] text-foreground/30 whitespace-nowrap">
                    {new Date(t.requested_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
