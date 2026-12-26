import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Item = { id: string; titre: string; description: string | null; type: string | null; categorie: string | null; image_url: string | null; lien: string | null; ordre: number | null; created_at: string };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";
const empty = { titre: "", description: null as string | null, type: null as string | null, categorie: null as string | null, image_url: null as string | null, lien: null as string | null };

const categories = ["affiche", "identité", "web", "plateforme", "édition", "motion", "autre"];
const types = ["image", "vidéo", "plateforme", "document", "autre"];

export function PortfolioSectionAdmin() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [filterCat, setFilterCat] = useState("tous");

  async function fetchAll() {
    const { data } = await supabase.from("portfolio_items").select("*").order("ordre", { ascending: true });
    if (data) setItems(data as Item[]);
    setLoading(false);
  }
  useEffect(() => { fetchAll(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    if (editId) {
      const { error } = await supabase.from("portfolio_items").update(form).eq("id", editId);
      if (error) toast.error("Erreur"); else { toast.success("Mis à jour"); setModal(false); fetchAll(); }
    } else {
      const { error } = await supabase.from("portfolio_items").insert({ ...form, ordre: items.length });
      if (error) toast.error("Erreur"); else { toast.success("Ajouté"); setModal(false); fetchAll(); }
    }
    setSaving(false);
  }

  async function del(id: string) {
    if (!window.confirm("Supprimer ?")) return;
    await supabase.from("portfolio_items").delete().eq("id", id);
    setItems((p) => p.filter((x) => x.id !== id));
    toast.success("Supprimé");
  }

  const allCats = ["tous", ...categories];
  const filtered = filterCat === "tous" ? items : items.filter((x) => x.categorie === filterCat);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex gap-1 flex-wrap">
          {allCats.map((c) => (
            <button key={c} onClick={() => setFilterCat(c)} className={`rounded-sm px-2.5 py-1 font-dm-sans text-[10px] uppercase tracking-widest transition-colors ${filterCat === c ? "bg-primary text-primary-foreground" : "border border-foreground/10 text-foreground/40 hover:text-foreground"}`}>
              {c}
            </button>
          ))}
        </div>
        <button onClick={() => { setForm(empty); setEditId(null); setModal(true); }} className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <Plus className="h-3.5 w-3.5" /> Ajouter
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="aspect-video rounded-sm" />)}</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="group relative rounded-sm border border-foreground/10 overflow-hidden">
              {item.image_url ? (
                <img src={item.image_url} alt={item.titre} className="w-full aspect-video object-cover" />
              ) : (
                <div className="w-full aspect-video bg-foreground/5 flex items-center justify-center">
                  <span className="font-dm-sans text-xs text-foreground/20">{item.categorie ?? "—"}</span>
                </div>
              )}
              <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-3">
                <p className="font-dm-sans text-xs font-semibold text-white text-center">{item.titre}</p>
                <div className="flex gap-2">
                  <button onClick={() => { setForm({ titre: item.titre, description: item.description, type: item.type, categorie: item.categorie, image_url: item.image_url, lien: item.lien }); setEditId(item.id); setModal(true); }} className="rounded-sm bg-white/10 p-2 text-white hover:bg-white/20 transition-colors">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => del(item.id)} className="rounded-sm bg-white/10 p-2 text-white hover:bg-primary/80 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="p-2 border-t border-foreground/10">
                <p className="font-dm-sans text-xs font-medium text-foreground truncate">{item.titre}</p>
                <p className="font-dm-sans text-[10px] text-foreground/35">{[item.categorie, item.type].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <p className="col-span-3 py-12 text-center font-dm-sans text-sm text-foreground/30">Aucun élément.</p>}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-sm bg-card border border-border p-8 shadow-xl my-8">
            <h3 className="mb-6 font-dm-serif text-2xl text-foreground">{editId ? "Modifier" : "Nouvel élément"}</h3>
            <form onSubmit={save} className="flex flex-col gap-4">
              <input className={inputCls} required placeholder="Titre *" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
              <textarea className={inputCls} rows={3} placeholder="Description" value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              <div className="grid grid-cols-2 gap-3">
                <select className={inputCls} value={form.categorie ?? ""} onChange={(e) => setForm({ ...form, categorie: e.target.value || null })}>
                  <option value="">Catégorie</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select className={inputCls} value={form.type ?? ""} onChange={(e) => setForm({ ...form, type: e.target.value || null })}>
                  <option value="">Type</option>
                  {types.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <input className={inputCls} placeholder="URL image" value={form.image_url ?? ""} onChange={(e) => setForm({ ...form, image_url: e.target.value || null })} />
              <input className={inputCls} placeholder="Lien externe (optionnel)" value={form.lien ?? ""} onChange={(e) => setForm({ ...form, lien: e.target.value || null })} />
              {form.image_url && (
                <img src={form.image_url} alt="preview" className="w-full aspect-video object-cover rounded-sm border border-foreground/10" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
              )}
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
