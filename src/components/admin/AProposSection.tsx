import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { HeroSection } from "./HeroSection";
import { RdvSection } from "./RdvSection";
import { AboutPhotosSection } from "./AboutPhotosSection";
import { MerciSection } from "./MerciSection";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

type Profil = {
  id: string;
  nom: string | null;
  titre: string | null;
  institution: string | null;
  bio: string | null;
  email: string | null;
  photo_url: string | null;
  cv_url: string | null;
};

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

type SubTab = "profil" | "reseaux" | "rdv" | "hero" | "galerie" | "merci";

export function AProposSection({ sub }: { sub?: SubTab }) {
  const [subTab, setSubTab] = useState<SubTab>(sub ?? "profil");

  useEffect(() => { if (sub) setSubTab(sub); }, [sub]);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ nom: "", titre: "", institution: "", bio: "", email: "", photo_url: "", cv_url: "" });
  const [reseaux, setReseaux] = useState({ linkedin_url: "", researchgate_url: "", googlescholar_url: "", orcid_url: "" });
  const [saving, setSaving] = useState(false);
  const [savingReseaux, setSavingReseaux] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showReseauxSql, setShowReseauxSql] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from("profil").select("*").single().then(({ data }) => {
      if (data) {
        const d = data as Profil & Record<string, unknown>;
        setProfil(d as Profil);
        setForm({ nom: d.nom ?? "", titre: d.titre ?? "", institution: d.institution ?? "", bio: d.bio ?? "", email: d.email ?? "", photo_url: d.photo_url ?? "", cv_url: d.cv_url ?? "" });
        setReseaux({
          linkedin_url: (d.linkedin_url as string) ?? "",
          researchgate_url: (d.researchgate_url as string) ?? "",
          googlescholar_url: (d.googlescholar_url as string) ?? "",
          orcid_url: (d.orcid_url as string) ?? "",
        });
      }
      setLoading(false);
    });
  }, []);

  async function saveProfil(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = { nom: form.nom || null, titre: form.titre || null, institution: form.institution || null, bio: form.bio || null, email: form.email || null, photo_url: form.photo_url || null, cv_url: form.cv_url || null };
    if (profil) {
      const { error } = await supabase.from("profil").update(payload).eq("id", profil.id);
      if (error) toast.error("Erreur : " + error.message + (error.details ? ` - ${error.details}` : ""));
      else toast.success("Profil mis à jour");
    } else {
      const { data, error } = await supabase.from("profil").insert(payload).select().single();
      if (error) toast.error("Erreur : " + error.message);
      else { setProfil(data as Profil); toast.success("Profil créé"); }
    }
    setSaving(false);
  }

  async function uploadProfilePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const safeName = file.name
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-");
    const path = `profil/${Date.now()}-${safeName}`;
    const { error: upErr } = await supabase.storage.from("images").upload(path, file, { upsert: false });
    if (upErr) { toast.error("Erreur upload : " + upErr.message); setUploadingPhoto(false); return; }
    const { data: { publicUrl } } = supabase.storage.from("images").getPublicUrl(path);
    setForm((f) => ({ ...f, photo_url: publicUrl }));
    if (profil) {
      const { error } = await supabase.from("profil").update({ photo_url: publicUrl }).eq("id", profil.id);
      if (error) toast.error("Upload OK mais erreur sauvegarde : " + error.message);
      else toast.success("Photo de profil enregistrée");
    } else {
      toast.success("Photo uploadée - enregistre le profil pour sauvegarder");
    }
    setUploadingPhoto(false);
    if (photoRef.current) photoRef.current.value = "";
  }

  async function saveReseaux() {
    if (!profil) { toast.error("Profil introuvable"); return; }
    setSavingReseaux(true);
    const payload = {
      linkedin_url: reseaux.linkedin_url || null,
      researchgate_url: reseaux.researchgate_url || null,
      googlescholar_url: reseaux.googlescholar_url || null,
      orcid_url: reseaux.orcid_url || null,
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await supabase.from("profil").update(payload as any).eq("id", profil.id);
    if (error) toast.error("Erreur : " + error.message);
    else toast.success("Réseaux enregistrés");
    setSavingReseaux(false);
  }

  const subTabs: { id: SubTab; label: string }[] = [
    { id: "profil",   label: "Profil" },
    { id: "reseaux",  label: "Réseaux académiques" },
    { id: "rdv",      label: "Rendez-vous" },
    { id: "hero",     label: "Hero Images" },
    { id: "galerie",  label: "Galerie À propos" },
    { id: "merci",    label: "Merci & Soutenance" },
  ];

  if (loading) return (
    <div className="max-w-xl flex flex-col gap-4">
      {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 rounded-sm" />)}
    </div>
  );

  return (
    <div className="max-w-2xl">
      <div className="hidden">
        {subTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 font-dm-sans text-xs font-medium transition-colors border-b-2 -mb-px ${subTab === t.id ? "border-primary text-primary" : "border-transparent text-foreground/40 hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "profil" && (
        <form onSubmit={saveProfil} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Nom complet</label>
              <input className={inputCls} placeholder="Abdoul Aziz Fall" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
              <p className="font-dm-sans text-[10px] text-foreground/25 mt-0.5">Attribut alt de ta photo + métadonnées internes</p>
            </div>
            <div>
              <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Email de contact</label>
              <input className={inputCls} type="email" placeholder="contact@exemple.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <p className="font-dm-sans text-[10px] text-foreground/25 mt-0.5">Page Contact</p>
            </div>
          </div>
          <div>
            <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Titre / poste</label>
            <input className={inputCls} placeholder="Designer graphique & Chercheur" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
            <p className="font-dm-sans text-[10px] text-foreground/25 mt-0.5">Affiché en petit sous ton nom sur la page À propos</p>
          </div>
          <div>
            <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Institution</label>
            <input className={inputCls} placeholder="Université …" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
            <p className="font-dm-sans text-[10px] text-foreground/25 mt-0.5">Affiché sur la page Contact (à droite du formulaire)</p>
          </div>
          <div>
            <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Photo de profil</label>
            <div className="flex gap-2">
              <input className={inputCls} placeholder="https://… ou utilise le bouton upload →" value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} />
              <label className={`cursor-pointer shrink-0 inline-flex items-center gap-1.5 rounded-sm border border-foreground/15 px-3 py-2 font-dm-sans text-xs text-foreground/50 hover:border-primary hover:text-primary transition-colors ${uploadingPhoto ? "opacity-50 pointer-events-none" : ""}`}>
                <Upload className="h-3.5 w-3.5" />
                {uploadingPhoto ? "…" : "Upload"}
                <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={uploadProfilePhoto} />
              </label>
            </div>
            <p className="font-dm-sans text-[10px] text-foreground/25 mt-0.5">Hero de la page À propos - portrait recommandé</p>
            {form.photo_url && (
              <img src={form.photo_url} alt="Aperçu" className="mt-2 w-20 h-20 object-cover rounded-sm border border-foreground/10" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            )}
          </div>
          <div>
            <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">URL CV (PDF)</label>
            <input className={inputCls} placeholder="https://…" value={form.cv_url} onChange={(e) => setForm({ ...form, cv_url: e.target.value })} />
            <p className="font-dm-sans text-[10px] text-foreground/25 mt-0.5">Bouton téléchargement dans le hero À propos</p>
          </div>
          <div>
            <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Biographie</label>
            <p className="font-dm-sans text-[10px] text-foreground/25 mb-1.5">Texte affiché en italique sous ton nom dans le hero - reste court (2-3 phrases)</p>
            <Suspense fallback={<Skeleton className="h-40 rounded-sm" />}>
              <RichTextEditor content={form.bio} onChange={(html) => setForm({ ...form, bio: html })} />
            </Suspense>
          </div>
          <div className="pt-2">
            <button type="submit" disabled={saving} className="rounded-sm bg-primary px-8 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
              {saving ? "Enregistrement…" : "Enregistrer le profil"}
            </button>
          </div>
        </form>
      )}

      {subTab === "reseaux" && (
        <div className="flex flex-col gap-5">
          <p className="font-dm-sans text-xs text-foreground/35">Seuls les liens renseignés s'affichent sur le site public.</p>
          <div className="rounded-sm border border-foreground/10">
            <button
              onClick={() => setShowReseauxSql(s => !s)}
              className="w-full flex items-center justify-between px-4 py-2.5 font-dm-sans text-[10px] uppercase tracking-wider text-foreground/25 hover:text-foreground/40 transition-colors"
            >
              <span>SQL de migration (si colonnes absentes)</span>
              <span>{showReseauxSql ? "▲" : "▼"}</span>
            </button>
            {showReseauxSql && (
              <pre className="font-mono text-[10px] text-primary/80 bg-primary/5 rounded-sm mx-4 mb-4 p-3 overflow-x-auto whitespace-pre-wrap">{`ALTER TABLE public.profil
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
  ADD COLUMN IF NOT EXISTS researchgate_url TEXT,
  ADD COLUMN IF NOT EXISTS googlescholar_url TEXT,
  ADD COLUMN IF NOT EXISTS orcid_url TEXT;`}</pre>
            )}
          </div>
          {[
            { key: "linkedin_url",      label: "LinkedIn",       placeholder: "https://linkedin.com/in/…" },
            { key: "researchgate_url",  label: "ResearchGate",   placeholder: "https://www.researchgate.net/profile/…" },
            { key: "googlescholar_url", label: "Google Scholar", placeholder: "https://scholar.google.com/citations?user=…" },
            { key: "orcid_url",         label: "ORCID",          placeholder: "https://orcid.org/0000-…" },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">{label}</label>
              <input
                className={inputCls}
                placeholder={placeholder}
                value={reseaux[key as keyof typeof reseaux]}
                onChange={(e) => setReseaux({ ...reseaux, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="pt-2">
            <button onClick={saveReseaux} disabled={savingReseaux} className="rounded-sm bg-primary px-8 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
              {savingReseaux ? "Enregistrement…" : "Enregistrer les réseaux"}
            </button>
          </div>
        </div>
      )}

      {subTab === "rdv" && <RdvSection />}

      {subTab === "hero" && <HeroSection />}

      {subTab === "galerie" && <AboutPhotosSection />}

      {subTab === "merci" && <MerciSection />}
    </div>
  );
}
