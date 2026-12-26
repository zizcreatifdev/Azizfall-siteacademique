import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

type Poste = { id: string; titre: string; description: string | null; missions: string | null; competences: string | null; duree: string | null; remuneration: number | null; devise: string | null; date_debut: string | null; date_fin: string | null; statut: string | null; created_at: string };

const empty: Omit<Poste, "id" | "created_at"> = { titre: "", description: null, missions: null, competences: null, duree: null, remuneration: null, devise: "FCFA", date_debut: null, date_fin: null, statut: "ouvert" };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

export function PostesSection() {
  const [postes, setPostes] = useState<Poste[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Omit<Poste, "id" | "created_at">>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [descMode, setDescMode] = useState<"visuel" | "code">("visuel");

  async function fetch() {
    const { data } = await supabase.from("postes").select("*").order("created_at", { ascending: false });
    if (data) setPostes(data as Poste[]);
    setLoading(false);
  }
  useEffect(() => { fetch(); }, []);

  function openAdd() { setForm(empty); setEditId(null); setDescMode("visuel"); setModal(true); }
  function openEdit(p: Poste) {
    const descHtml = p.description && !p.description.trimStart().startsWith("<") ? `<p>${p.description}</p>` : (p.description ?? "");
    setForm({ titre: p.titre, description: descHtml, missions: p.missions, competences: p.competences, duree: p.duree, remuneration: p.remuneration, devise: p.devise, date_debut: p.date_debut, date_fin: p.date_fin, statut: p.statut });
    setEditId(p.id);
    setDescMode("visuel");
    setModal(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, remuneration: form.remuneration ? Number(form.remuneration) : null };
    if (editId) {
      const { error } = await supabase.from("postes").update(payload).eq("id", editId);
      if (error) toast.error("Erreur"); else { toast.success("Poste mis à jour"); setModal(false); fetch(); }
    } else {
      const { error } = await supabase.from("postes").insert(payload);
      if (error) toast.error("Erreur"); else { toast.success("Poste créé"); setModal(false); fetch(); }
    }
    setSaving(false);
  }

  async function toggleStatut(p: Poste) {
    const statut = p.statut === "ouvert" ? "fermé" : "ouvert";
    await supabase.from("postes").update({ statut }).eq("id", p.id);
    setPostes((prev) => prev.map((x) => x.id === p.id ? { ...x, statut } : x));
  }

  async function del(id: string) {
    if (!window.confirm("Supprimer ce poste ?")) return;
    await supabase.from("postes").delete().eq("id", id);
    setPostes((p) => p.filter((x) => x.id !== id));
    toast.success("Poste supprimé");
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <p className="font-dm-sans text-xs text-foreground/40">{postes.length} poste{postes.length !== 1 ? "s" : ""}</p>
        <button onClick={openAdd} className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouveau poste
        </button>
      </div>

      {loading ? <div className="flex flex-col gap-3">{[1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-sm" />)}</div> : (
        <div className="flex flex-col gap-3">
          {postes.map((p) => (
            <div key={p.id} className="rounded-sm border border-foreground/10 p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-dm-serif text-base text-foreground">{p.titre}</h3>
                  <span className={`rounded-sm px-1.5 py-0.5 font-dm-sans text-[10px] uppercase tracking-wider ${p.statut === "ouvert" ? "bg-green-500/15 text-green-400" : "bg-foreground/10 text-foreground/40"}`}>
                    {p.statut}
                  </span>
                </div>
                <p className="font-dm-sans text-xs text-foreground/40 mt-0.5">
                  {[p.duree, p.remuneration ? `${p.remuneration.toLocaleString("fr-FR")} ${p.devise ?? "FCFA"}/mois` : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => toggleStatut(p)} title={p.statut === "ouvert" ? "Fermer" : "Ouvrir"} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground transition-colors">
                  {p.statut === "ouvert" ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <button onClick={() => openEdit(p)} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground transition-colors">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => del(p.id)} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-primary transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {postes.length === 0 && <p className="py-12 text-center font-dm-sans text-sm text-foreground/30">Aucun poste. Créez-en un.</p>}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-sm bg-card border border-border p-8 shadow-xl my-8">
            <h3 className="mb-6 font-dm-serif text-2xl text-foreground">{editId ? "Modifier le poste" : "Nouveau poste"}</h3>
            <form onSubmit={save} className="flex flex-col gap-4">
              <input className={inputCls} placeholder="Titre du poste *" required value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <input className={inputCls} placeholder="Durée (ex: 6 mois)" value={form.duree ?? ""} onChange={(e) => setForm({ ...form, duree: e.target.value || null })} />
                <div className="flex gap-2">
                  <input className={inputCls} type="number" placeholder="Rémunération" value={form.remuneration ?? ""} onChange={(e) => setForm({ ...form, remuneration: e.target.value ? Number(e.target.value) : null })} />
                  <input className="w-24 rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground outline-none focus:border-primary transition-colors" placeholder="FCFA" value={form.devise ?? ""} onChange={(e) => setForm({ ...form, devise: e.target.value || null })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input className={inputCls} type="date" placeholder="Date début" value={form.date_debut ?? ""} onChange={(e) => setForm({ ...form, date_debut: e.target.value || null })} />
                <input className={inputCls} type="date" placeholder="Date fin" value={form.date_fin ?? ""} onChange={(e) => setForm({ ...form, date_fin: e.target.value || null })} />
              </div>

              {/* Description avec TipTap */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Description</label>
                  <div className="flex gap-1">
                    {(["visuel", "code"] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setDescMode(m)} className={`rounded-sm px-2 py-0.5 font-dm-sans text-[10px] uppercase tracking-widest transition-colors ${descMode === m ? "bg-primary text-primary-foreground" : "border border-foreground/10 text-foreground/40"}`}>{m}</button>
                    ))}
                  </div>
                </div>
                {descMode === "code" ? (
                  <textarea className={inputCls} rows={6} placeholder="HTML…" value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                ) : (
                  <Suspense fallback={<Skeleton className="h-32 rounded-sm" />}>
                    <RichTextEditor content={form.description ?? ""} onChange={(html) => setForm({ ...form, description: html || null })} />
                  </Suspense>
                )}
              </div>

              <textarea className={inputCls} rows={4} placeholder="Missions (une par ligne)" value={form.missions ?? ""} onChange={(e) => setForm({ ...form, missions: e.target.value || null })} />
              <textarea className={inputCls} rows={4} placeholder="Compétences requises (une par ligne)" value={form.competences ?? ""} onChange={(e) => setForm({ ...form, competences: e.target.value || null })} />

              <select className={inputCls} value={form.statut ?? "ouvert"} onChange={(e) => setForm({ ...form, statut: e.target.value })}>
                <option value="ouvert">Ouvert</option>
                <option value="fermé">Fermé</option>
              </select>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                  {saving ? "Enregistrement…" : "Enregistrer"}
                </button>
                <button type="button" onClick={() => setModal(false)} className="rounded-sm border border-foreground/10 px-6 py-2.5 font-dm-sans text-xs text-foreground/50 hover:text-foreground transition-colors">
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
