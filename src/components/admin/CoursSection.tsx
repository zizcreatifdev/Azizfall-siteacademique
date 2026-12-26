import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

type Cours = { id: string; titre: string; description: string | null; niveau: string | null; duree: string | null; image_url: string | null; ordre: number | null; created_at: string };
type Ressource = { id: string; cours_id: string | null; titre: string; type: string | null; url: string | null; fichier_url: string | null; niveau_acces: string | null };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";
const emptyC = { titre: "", description: null as string | null, niveau: null as string | null, duree: null as string | null, image_url: null as string | null };
const emptyR = { titre: "", type: null as string | null, url: null as string | null, fichier_url: null as string | null, niveau_acces: "libre" as string | null };

export function CoursSection() {
  const [cours, setCours] = useState<Cours[]>([]);
  const [ressources, setRessources] = useState<Ressource[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [modal, setModal] = useState<"cours" | "ressource" | null>(null);
  const [formC, setFormC] = useState(emptyC);
  const [formR, setFormR] = useState(emptyR);
  const [editId, setEditId] = useState<string | null>(null);
  const [selectedCoursId, setSelectedCoursId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function fetchAll() {
    const [c, r] = await Promise.all([
      supabase.from("cours").select("*").order("ordre", { ascending: true }),
      supabase.from("ressources").select("*"),
    ]);
    if (c.data) setCours(c.data as Cours[]);
    if (r.data) setRessources(r.data as Ressource[]);
    setLoading(false);
  }
  useEffect(() => { fetchAll(); }, []);

  async function saveCours(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    if (editId) {
      const { error } = await supabase.from("cours").update(formC).eq("id", editId);
      if (error) toast.error("Erreur"); else { toast.success("Cours mis à jour"); setModal(null); fetchAll(); }
    } else {
      const { error } = await supabase.from("cours").insert({ ...formC, ordre: cours.length });
      if (error) toast.error("Erreur"); else { toast.success("Cours créé"); setModal(null); fetchAll(); }
    }
    setSaving(false);
  }

  async function delCours(id: string) {
    if (!window.confirm("Supprimer ce cours et ses ressources ?")) return;
    await supabase.from("cours").delete().eq("id", id);
    setCours((p) => p.filter((x) => x.id !== id));
    setRessources((p) => p.filter((x) => x.cours_id !== id));
    toast.success("Cours supprimé");
  }

  async function saveRessource(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    if (editId) {
      const { error } = await supabase.from("ressources").update(formR).eq("id", editId);
      if (error) toast.error("Erreur"); else { toast.success("Ressource mise à jour"); setModal(null); fetchAll(); }
    } else {
      const { error } = await supabase.from("ressources").insert({ ...formR, cours_id: selectedCoursId });
      if (error) toast.error("Erreur"); else { toast.success("Ressource ajoutée"); setModal(null); fetchAll(); }
    }
    setSaving(false);
  }

  async function delRessource(id: string) {
    await supabase.from("ressources").delete().eq("id", id);
    setRessources((p) => p.filter((x) => x.id !== id));
    toast.success("Ressource supprimée");
  }

  const niveaux = ["Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2", "Doctorat", "Professionnel"];
  const typesR = ["pdf", "video", "lien", "exercice", "support", "autre"];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <p className="font-dm-sans text-xs text-foreground/40">{cours.length} cours</p>
        <button onClick={() => { setFormC(emptyC); setEditId(null); setModal("cours"); }} className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouveau cours
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-sm" />)}</div>
      ) : (
        <div className="flex flex-col gap-2">
          {cours.map((c) => {
            const isOpen = expanded === c.id;
            const rcs = ressources.filter((r) => r.cours_id === c.id);
            return (
              <div key={c.id} className="rounded-sm border border-foreground/10">
                <div className="flex items-center gap-3 p-4 cursor-pointer" onClick={() => setExpanded(isOpen ? null : c.id)}>
                  {isOpen ? <ChevronDown className="h-4 w-4 text-foreground/30" /> : <ChevronRight className="h-4 w-4 text-foreground/30" />}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-dm-serif text-base text-foreground">{c.titre}</h3>
                    <p className="font-dm-sans text-xs text-foreground/40">{[c.niveau, c.duree, `${rcs.length} ressource${rcs.length !== 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => { setFormC({ titre: c.titre, description: c.description, niveau: c.niveau, duree: c.duree, image_url: c.image_url }); setEditId(c.id); setModal("cours"); }} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground transition-colors">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => delCours(c.id)} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-primary transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {isOpen && (
                  <div className="border-t border-foreground/10 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Ressources</p>
                      <button onClick={() => { setFormR(emptyR); setEditId(null); setSelectedCoursId(c.id); setModal("ressource"); }} className="inline-flex items-center gap-1.5 rounded-sm border border-foreground/15 px-3 py-1.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground hover:border-foreground/30 transition-colors">
                        <Plus className="h-3 w-3" /> Ajouter
                      </button>
                    </div>
                    {rcs.length === 0 ? (
                      <p className="font-dm-sans text-xs text-foreground/25 py-2">Aucune ressource</p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {rcs.map((r) => (
                          <div key={r.id} className="flex items-center gap-3 rounded-sm bg-foreground/3 px-3 py-2">
                            <span className={`rounded-sm px-1.5 py-0.5 font-dm-sans text-[10px] uppercase tracking-wider bg-foreground/8 text-foreground/40`}>{r.type ?? "—"}</span>
                            <span className="flex-1 font-dm-sans text-xs text-foreground">{r.titre}</span>
                            <span className={`font-dm-sans text-[10px] ${r.niveau_acces === "libre" ? "text-green-400" : "text-primary"}`}>{r.niveau_acces}</span>
                            <button onClick={() => { setFormR({ titre: r.titre, type: r.type, url: r.url, fichier_url: r.fichier_url, niveau_acces: r.niveau_acces }); setEditId(r.id); setSelectedCoursId(r.cours_id); setModal("ressource"); }} className="p-1 text-foreground/30 hover:text-foreground transition-colors">
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button onClick={() => delRessource(r.id)} className="p-1 text-foreground/30 hover:text-primary transition-colors">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {cours.length === 0 && <p className="py-12 text-center font-dm-sans text-sm text-foreground/30">Aucun cours.</p>}
        </div>
      )}

      {/* Modal cours */}
      {modal === "cours" && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-sm bg-card border border-border p-8 shadow-xl my-8">
            <h3 className="mb-6 font-dm-serif text-2xl text-foreground">{editId ? "Modifier le cours" : "Nouveau cours"}</h3>
            <form onSubmit={saveCours} className="flex flex-col gap-4">
              <input className={inputCls} required placeholder="Titre *" value={formC.titre} onChange={(e) => setFormC({ ...formC, titre: e.target.value })} />
              <select className={inputCls} value={formC.niveau ?? ""} onChange={(e) => setFormC({ ...formC, niveau: e.target.value || null })}>
                <option value="">Niveau (optionnel)</option>
                {niveaux.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <input className={inputCls} placeholder="Durée (ex: 30h)" value={formC.duree ?? ""} onChange={(e) => setFormC({ ...formC, duree: e.target.value || null })} />
              <input className={inputCls} placeholder="URL image (optionnel)" value={formC.image_url ?? ""} onChange={(e) => setFormC({ ...formC, image_url: e.target.value || null })} />
              <Suspense fallback={<Skeleton className="h-32 rounded-sm" />}>
                <RichTextEditor content={formC.description ?? ""} onChange={(html) => setFormC({ ...formC, description: html || null })} />
              </Suspense>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button type="button" onClick={() => setModal(null)} className="rounded-sm border border-foreground/10 px-6 py-2.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground transition-colors">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal ressource */}
      {modal === "ressource" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-sm bg-card border border-border p-8 shadow-xl">
            <h3 className="mb-6 font-dm-serif text-2xl text-foreground">{editId ? "Modifier" : "Nouvelle ressource"}</h3>
            <form onSubmit={saveRessource} className="flex flex-col gap-4">
              <input className={inputCls} required placeholder="Titre *" value={formR.titre} onChange={(e) => setFormR({ ...formR, titre: e.target.value })} />
              <select className={inputCls} value={formR.type ?? ""} onChange={(e) => setFormR({ ...formR, type: e.target.value || null })}>
                <option value="">Type</option>
                {typesR.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input className={inputCls} placeholder="URL en ligne (optionnel)" value={formR.url ?? ""} onChange={(e) => setFormR({ ...formR, url: e.target.value || null })} />
              <input className={inputCls} placeholder="URL fichier PDF (optionnel)" value={formR.fichier_url ?? ""} onChange={(e) => setFormR({ ...formR, fichier_url: e.target.value || null })} />
              <select className={inputCls} value={formR.niveau_acces ?? "libre"} onChange={(e) => setFormR({ ...formR, niveau_acces: e.target.value })}>
                <option value="libre">Libre</option>
                <option value="inscription">Sur inscription</option>
                <option value="token">Token requis</option>
              </select>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button type="button" onClick={() => setModal(null)} className="rounded-sm border border-foreground/10 px-6 py-2.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground transition-colors">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
