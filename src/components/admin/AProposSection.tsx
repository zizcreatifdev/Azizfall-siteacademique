import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

type Profil = { id: string; nom: string | null; titre: string | null; institution: string | null; bio: string | null; email: string | null; photo_url: string | null; cv_url: string | null };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

export function AProposSection() {
  const [profil, setProfil] = useState<Profil | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ nom: "", titre: "", institution: "", bio: "", email: "", photo_url: "", cv_url: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("profil").select("*").single().then(({ data }) => {
      if (data) {
        setProfil(data as Profil);
        setForm({ nom: data.nom ?? "", titre: data.titre ?? "", institution: data.institution ?? "", bio: data.bio ?? "", email: data.email ?? "", photo_url: data.photo_url ?? "", cv_url: data.cv_url ?? "" });
      }
      setLoading(false);
    });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const payload = { nom: form.nom || null, titre: form.titre || null, institution: form.institution || null, bio: form.bio || null, email: form.email || null, photo_url: form.photo_url || null, cv_url: form.cv_url || null };
    if (profil) {
      const { error } = await supabase.from("profil").update(payload).eq("id", profil.id);
      if (error) toast.error("Erreur"); else toast.success("Profil mis à jour");
    } else {
      const { data, error } = await supabase.from("profil").insert(payload).select().single();
      if (error) toast.error("Erreur"); else { setProfil(data as Profil); toast.success("Profil créé"); }
    }
    setSaving(false);
  }

  if (loading) return (
    <div className="max-w-xl flex flex-col gap-4">
      {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 rounded-sm" />)}
    </div>
  );

  return (
    <div className="max-w-2xl">
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Nom complet</label>
            <input className={inputCls} placeholder="Abdoul Aziz Fall" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
          </div>
          <div>
            <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Email de contact</label>
            <input className={inputCls} type="email" placeholder="contact@exemple.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Titre / poste</label>
          <input className={inputCls} placeholder="Designer graphique & Chercheur" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
        </div>
        <div>
          <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Institution</label>
          <input className={inputCls} placeholder="Université …" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
        </div>
        <div>
          <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Photo (URL)</label>
          <input className={inputCls} placeholder="https://…" value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} />
          {form.photo_url && (
            <img src={form.photo_url} alt="Aperçu photo" className="mt-2 w-20 h-20 object-cover rounded-full border border-foreground/10" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          )}
        </div>
        <div>
          <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">URL CV (PDF)</label>
          <input className={inputCls} placeholder="https://…" value={form.cv_url} onChange={(e) => setForm({ ...form, cv_url: e.target.value })} />
        </div>
        <div>
          <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Biographie</label>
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
    </div>
  );
}
