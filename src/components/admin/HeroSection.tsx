import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";

type HeroImage = { id: string; url: string; alt: string | null; ordre: number | null; created_at: string; focal_point: string | null };

const inputCls = "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

// Grille 3×3 - position CSS object-position
const FOCAL_GRID = [
  ["top left",    "top center",    "top right"],
  ["center left", "center center", "center right"],
  ["bottom left", "bottom center", "bottom right"],
];

function FocalPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <p className="font-dm-sans text-[10px] uppercase tracking-wider text-foreground/40 mb-1.5">Point focal (zone visible)</p>
      <div className="grid grid-cols-3 gap-0.5 w-24">
        {FOCAL_GRID.map((row) =>
          row.map((pos) => (
            <button key={pos} type="button" onClick={() => onChange(pos)}
              title={pos}
              className={`h-7 w-full rounded-sm transition-colors ${value === pos ? "bg-primary" : "bg-foreground/10 hover:bg-foreground/20"}`} />
          ))
        )}
      </div>
    </div>
  );
}

export function HeroSection() {
  const [images, setImages] = useState<HeroImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ url: "", alt: "", focal_point: "center center" });
  const [saving, setSaving] = useState(false);
  const [editingFocal, setEditingFocal] = useState<string | null>(null);

  async function load() {
    const { data } = await supabase.from("hero_images").select("*").order("ordre", { ascending: true });
    if (data) setImages(data as HeroImage[]);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const nextOrdre = images.length;
    const { error } = await supabase.from("hero_images").insert({
      url: form.url, alt: form.alt || null, ordre: nextOrdre, focal_point: form.focal_point,
    });
    if (error) toast.error("Erreur"); else { toast.success("Image ajoutée"); setModal(false); setForm({ url: "", alt: "", focal_point: "center center" }); load(); }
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

  async function saveFocal(id: string, focal_point: string) {
    const { error } = await supabase.from("hero_images").update({ focal_point }).eq("id", id);
    if (error) toast.error("Erreur"); else {
      setImages((prev) => prev.map((img) => img.id === id ? { ...img, focal_point } : img));
      toast.success("Point focal sauvegardé");
      setEditingFocal(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-dm-sans text-xs text-foreground/40">{images.length} image{images.length !== 1 ? "s" : ""}</p>
          <p className="font-dm-sans text-[10px] text-foreground/25 mt-0.5">Format recommandé : paysage 16/9, min 1920×1080px, JPG ou WebP</p>
        </div>
        <button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-primary/85 transition-colors">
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
            <div key={img.id} className="rounded-sm border border-foreground/10 overflow-hidden">
              {/* Aperçu avec point focal appliqué */}
              <div className="relative group aspect-video overflow-hidden bg-black">
                <img src={img.url} alt={img.alt ?? ""} className="w-full h-full object-cover"
                  style={{ objectPosition: img.focal_point ?? "center center" }}
                  onError={(e) => { (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='60'%3E%3Crect fill='%23333' width='100' height='60'/%3E%3C/svg%3E"; }} />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button onClick={() => moveUp(idx)} title="Remonter" className="rounded-sm bg-white/10 p-2 text-white hover:bg-white/20 transition-colors">
                    <GripVertical className="h-4 w-4" />
                  </button>
                  <button onClick={() => setEditingFocal(editingFocal === img.id ? null : img.id)}
                    className="rounded-sm bg-white/10 px-3 py-2 font-dm-sans text-[10px] text-white hover:bg-white/20 transition-colors">
                    Recadrer
                  </button>
                  <button onClick={() => del(img.id)} className="rounded-sm bg-white/10 p-2 text-white hover:bg-primary/80 transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Sélecteur focal point en ligne */}
              {editingFocal === img.id && (
                <div className="p-3 border-t border-foreground/10 bg-foreground/[0.02]">
                  <p className="font-dm-sans text-[10px] text-foreground/40 mb-2 uppercase tracking-wider">Choisir la zone visible</p>
                  <div className="flex items-start gap-4">
                    {/* Grille 3×3 */}
                    <div className="grid grid-cols-3 gap-1 w-20 shrink-0">
                      {FOCAL_GRID.map((row) =>
                        row.map((pos) => (
                          <button key={pos} type="button"
                            onClick={() => setImages((prev) => prev.map((x) => x.id === img.id ? { ...x, focal_point: pos } : x))}
                            title={pos}
                            className={`h-6 w-full rounded-sm transition-colors ${(img.focal_point ?? "center center") === pos ? "bg-primary" : "bg-foreground/10 hover:bg-foreground/20"}`} />
                        ))
                      )}
                    </div>
                    {/* Aperçu live */}
                    <div className="flex-1 aspect-video overflow-hidden rounded-sm border border-foreground/10">
                      <img src={img.url} alt="" className="w-full h-full object-cover transition-all duration-300"
                        style={{ objectPosition: img.focal_point ?? "center center" }} />
                    </div>
                  </div>
                  <button onClick={() => saveFocal(img.id, img.focal_point ?? "center center")}
                    className="mt-2 w-full rounded-sm bg-primary py-1.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors">
                    Sauvegarder
                  </button>
                </div>
              )}

              <div className="p-2 border-t border-foreground/10">
                <p className="font-dm-sans text-[10px] text-foreground/40 truncate">{img.alt ?? "(sans légende)"}</p>
                <p className="font-dm-sans text-[10px] text-foreground/20">Ordre {idx + 1} · {img.focal_point ?? "center"}</p>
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
                <div>
                  <img src={form.url} alt="preview" className="w-full aspect-video object-cover rounded-sm border border-foreground/10 mb-3"
                    style={{ objectPosition: form.focal_point }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                  <div className="flex items-start gap-4">
                    <FocalPicker value={form.focal_point} onChange={(v) => setForm({ ...form, focal_point: v })} />
                    <p className="font-dm-sans text-[10px] text-foreground/30 mt-5 italic">Cliquez sur la zone où se trouve le sujet principal</p>
                  </div>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-primary/85 disabled:opacity-50 transition-colors">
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
