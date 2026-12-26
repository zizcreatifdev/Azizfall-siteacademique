import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";

type HeroImage = { id: string; url: string; alt: string | null; ordre: number | null; created_at: string };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

export function HeroSection() {
  const [images, setImages] = useState<HeroImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ url: "", alt: "" });
  const [saving, setSaving] = useState(false);

  async function fetch() {
    const { data } = await supabase.from("hero_images").select("*").order("ordre", { ascending: true });
    if (data) setImages(data as HeroImage[]);
    setLoading(false);
  }
  useEffect(() => { fetch(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const nextOrdre = images.length;
    const { error } = await supabase.from("hero_images").insert({ url: form.url, alt: form.alt || null, ordre: nextOrdre });
    if (error) toast.error("Erreur"); else { toast.success("Image ajoutée"); setModal(false); setForm({ url: "", alt: "" }); fetch(); }
    setSaving(false);
  }

  async function del(id: string) {
    if (!window.confirm("Supprimer cette image ?")) return;
    await supabase.from("hero_images").delete().eq("id", id);
    setImages((p) => p.filter((x) => x.id !== id));
    toast.success("Image supprimée");
  }

  async function moveUp(idx: number) {
    if (idx === 0) return;
    const copy = [...images];
    [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
    setImages(copy);
    await Promise.all(copy.map((img, i) => supabase.from("hero_images").update({ ordre: i }).eq("id", img.id)));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <p className="font-dm-sans text-xs text-foreground/40">{images.length} image{images.length !== 1 ? "s" : ""}</p>
        <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
          <Plus className="h-3.5 w-3.5" /> Ajouter
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="aspect-video rounded-sm" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {images.map((img, idx) => (
            <div key={img.id} className="group relative rounded-sm border border-foreground/10 overflow-hidden">
              <img src={img.url} alt={img.alt ?? ""} className="w-full aspect-video object-cover" onError={(e) => { (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='60'%3E%3Crect fill='%23333' width='100' height='60'/%3E%3C/svg%3E"; }} />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button onClick={() => moveUp(idx)} title="Remonter" className="rounded-sm bg-white/10 p-2 text-white hover:bg-white/20 transition-colors">
                  <GripVertical className="h-4 w-4" />
                </button>
                <button onClick={() => del(img.id)} className="rounded-sm bg-white/10 p-2 text-white hover:bg-primary/80 transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="p-2 border-t border-foreground/10">
                <p className="font-dm-sans text-[10px] text-foreground/40 truncate">{img.alt ?? "(sans légende)"}</p>
                <p className="font-dm-sans text-[10px] text-foreground/20">Ordre {idx + 1}</p>
              </div>
            </div>
          ))}
          {images.length === 0 && <p className="col-span-3 py-12 text-center font-dm-sans text-sm text-foreground/30">Aucune image.</p>}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-sm bg-card border border-border p-8 shadow-xl">
            <h3 className="mb-6 font-dm-serif text-2xl text-foreground">Nouvelle image hero</h3>
            <form onSubmit={add} className="flex flex-col gap-4">
              <div>
                <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">URL de l'image *</label>
                <input className={inputCls} required placeholder="https://…" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
              </div>
              <div>
                <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">Légende / alt</label>
                <input className={inputCls} placeholder="Description de l'image" value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} />
              </div>
              {form.url && (
                <img src={form.url} alt="preview" className="w-full aspect-video object-cover rounded-sm border border-foreground/10" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
              )}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors">
                  {saving ? "Ajout…" : "Ajouter"}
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
