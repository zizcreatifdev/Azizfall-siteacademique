import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

type Pub = { id: string; titre: string; auteurs: string | null; revue: string | null; annee: number | null; doi: string | null; resume: string | null; pdf_url: string | null; image_url: string | null; type: string | null; created_at: string };
type Article = { id: string; titre: string; contenu: string | null; extrait: string | null; image_url: string | null; statut: string | null; pdf_url: string | null; created_at: string };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";
const emptyPub = { titre: "", auteurs: null as string | null, revue: null as string | null, annee: null as number | null, doi: null as string | null, resume: null as string | null, pdf_url: null as string | null, image_url: null as string | null, type: "article" as string | null };
const emptyArt = { titre: "", contenu: null as string | null, extrait: null as string | null, image_url: null as string | null, statut: "brouillon" as string | null, pdf_url: null as string | null };

export function RechercheSectionAdmin() {
  const [tab, setTab] = useState<"publications" | "articles">("publications");
  const [pubs, setPubs] = useState<Pub[]>([]);
  const [arts, setArts] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [formP, setFormP] = useState(emptyPub);
  const [formA, setFormA] = useState(emptyArt);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function fetchAll() {
    const [p, a] = await Promise.all([
      supabase.from("publications").select("*").order("annee", { ascending: false }),
      supabase.from("articles").select("*").order("created_at", { ascending: false }),
    ]);
    if (p.data) setPubs(p.data as Pub[]);
    if (a.data) setArts(a.data as Article[]);
    setLoading(false);
  }
  useEffect(() => { fetchAll(); }, []);

  async function savePub(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const payload = { ...formP, annee: formP.annee ? Number(formP.annee) : null };
    if (editId) {
      const { error } = await supabase.from("publications").update(payload).eq("id", editId);
      if (error) toast.error("Erreur"); else { toast.success("Publication mise à jour"); setModal(false); fetchAll(); }
    } else {
      const { error } = await supabase.from("publications").insert(payload);
      if (error) toast.error("Erreur"); else { toast.success("Publication ajoutée"); setModal(false); fetchAll(); }
    }
    setSaving(false);
  }

  async function delPub(id: string) {
    if (!window.confirm("Supprimer ?")) return;
    await supabase.from("publications").delete().eq("id", id);
    setPubs((p) => p.filter((x) => x.id !== id));
    toast.success("Supprimé");
  }

  async function saveArt(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    if (editId) {
      const { error } = await supabase.from("articles").update(formA).eq("id", editId);
      if (error) toast.error("Erreur"); else { toast.success("Article mis à jour"); setModal(false); fetchAll(); }
    } else {
      const { error } = await supabase.from("articles").insert(formA);
      if (error) toast.error("Erreur"); else { toast.success("Article créé"); setModal(false); fetchAll(); }
    }
    setSaving(false);
  }

  async function delArt(id: string) {
    if (!window.confirm("Supprimer ?")) return;
    await supabase.from("articles").delete().eq("id", id);
    setArts((p) => p.filter((x) => x.id !== id));
    toast.success("Supprimé");
  }

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-1 mb-6">
        {(["publications", "articles"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-sm px-4 py-1.5 font-dm-sans text-xs uppercase tracking-widest transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "border border-foreground/10 text-foreground/40 hover:text-foreground"}`}>
            {t}
          </button>
        ))}
        <button onClick={() => { tab === "publications" ? setFormP(emptyPub) : setFormA(emptyArt); setEditId(null); setModal(true); }} className="ml-auto inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouveau
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-sm" />)}</div>
      ) : tab === "publications" ? (
        <div className="flex flex-col gap-3">
          {pubs.map((p) => (
            <div key={p.id} className="rounded-sm border border-foreground/10 p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-dm-serif text-base text-foreground">{p.titre}</h3>
                <p className="font-dm-sans text-xs text-foreground/40 truncate">{[p.auteurs, p.revue, p.annee?.toString()].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => { setFormP({ titre: p.titre, auteurs: p.auteurs, revue: p.revue, annee: p.annee, doi: p.doi, resume: p.resume, pdf_url: p.pdf_url, image_url: p.image_url, type: p.type }); setEditId(p.id); setModal(true); }} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground transition-colors">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => delPub(p.id)} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-primary transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {pubs.length === 0 && <p className="py-12 text-center font-dm-sans text-sm text-foreground/30">Aucune publication.</p>}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {arts.map((a) => (
            <div key={a.id} className="rounded-sm border border-foreground/10 p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-dm-serif text-base text-foreground">{a.titre}</h3>
                <p className="font-dm-sans text-xs text-foreground/40">{a.statut}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => { setFormA({ titre: a.titre, contenu: a.contenu, extrait: a.extrait, image_url: a.image_url, statut: a.statut, pdf_url: a.pdf_url }); setEditId(a.id); setModal(true); }} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground transition-colors">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => delArt(a.id)} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-primary transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {arts.length === 0 && <p className="py-12 text-center font-dm-sans text-sm text-foreground/30">Aucun article.</p>}
        </div>
      )}

      {/* Modal publication */}
      {modal && tab === "publications" && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-sm bg-card border border-border p-8 shadow-xl my-8">
            <h3 className="mb-6 font-dm-serif text-2xl text-foreground">{editId ? "Modifier la publication" : "Nouvelle publication"}</h3>
            <form onSubmit={savePub} className="flex flex-col gap-4">
              <input className={inputCls} required placeholder="Titre *" value={formP.titre} onChange={(e) => setFormP({ ...formP, titre: e.target.value })} />
              <input className={inputCls} placeholder="Auteurs" value={formP.auteurs ?? ""} onChange={(e) => setFormP({ ...formP, auteurs: e.target.value || null })} />
              <div className="grid grid-cols-2 gap-3">
                <input className={inputCls} placeholder="Revue / conférence" value={formP.revue ?? ""} onChange={(e) => setFormP({ ...formP, revue: e.target.value || null })} />
                <input className={inputCls} type="number" placeholder="Année" value={formP.annee ?? ""} onChange={(e) => setFormP({ ...formP, annee: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <input className={inputCls} placeholder="DOI" value={formP.doi ?? ""} onChange={(e) => setFormP({ ...formP, doi: e.target.value || null })} />
              <input className={inputCls} placeholder="URL PDF" value={formP.pdf_url ?? ""} onChange={(e) => setFormP({ ...formP, pdf_url: e.target.value || null })} />
              <input className={inputCls} placeholder="URL image couverture" value={formP.image_url ?? ""} onChange={(e) => setFormP({ ...formP, image_url: e.target.value || null })} />
              <Suspense fallback={<Skeleton className="h-32 rounded-sm" />}>
                <RichTextEditor content={formP.resume ?? ""} onChange={(html) => setFormP({ ...formP, resume: html || null })} />
              </Suspense>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button type="button" onClick={() => setModal(false)} className="rounded-sm border border-foreground/10 px-6 py-2.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground transition-colors">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal article */}
      {modal && tab === "articles" && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-sm bg-card border border-border p-8 shadow-xl my-8">
            <h3 className="mb-6 font-dm-serif text-2xl text-foreground">{editId ? "Modifier l'article" : "Nouvel article"}</h3>
            <form onSubmit={saveArt} className="flex flex-col gap-4">
              <input className={inputCls} required placeholder="Titre *" value={formA.titre} onChange={(e) => setFormA({ ...formA, titre: e.target.value })} />
              <input className={inputCls} placeholder="Extrait / description" value={formA.extrait ?? ""} onChange={(e) => setFormA({ ...formA, extrait: e.target.value || null })} />
              <input className={inputCls} placeholder="URL image" value={formA.image_url ?? ""} onChange={(e) => setFormA({ ...formA, image_url: e.target.value || null })} />
              <input className={inputCls} placeholder="URL PDF" value={formA.pdf_url ?? ""} onChange={(e) => setFormA({ ...formA, pdf_url: e.target.value || null })} />
              <select className={inputCls} value={formA.statut ?? "brouillon"} onChange={(e) => setFormA({ ...formA, statut: e.target.value })}>
                <option value="brouillon">Brouillon</option>
                <option value="publié">Publié</option>
              </select>
              <Suspense fallback={<Skeleton className="h-48 rounded-sm" />}>
                <RichTextEditor content={formA.contenu ?? ""} onChange={(html) => setFormA({ ...formA, contenu: html || null })} />
              </Suspense>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button type="button" onClick={() => setModal(false)} className="rounded-sm border border-foreground/10 px-6 py-2.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground transition-colors">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
