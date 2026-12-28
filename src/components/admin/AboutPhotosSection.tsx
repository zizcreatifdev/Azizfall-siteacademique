import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, Upload, GripVertical } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type AboutPhoto = { id: string; url: string; caption: string | null; ordre: number };

const inputCls =
  "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

export function AboutPhotosSection() {
  const [photos, setPhotos] = useState<AboutPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const { data } = await supabase
      .from("about_photos")
      .select("id,url,caption,ordre")
      .order("ordre", { ascending: true });
    setPhotos((data as AboutPhoto[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `about/${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
    const { error: upErr } = await supabase.storage
      .from("images")
      .upload(path, file, { upsert: false });
    if (upErr) {
      toast.error("Erreur upload : " + upErr.message);
      setUploading(false);
      return;
    }
    const { data: { publicUrl } } = supabase.storage.from("images").getPublicUrl(path);
    const ordre = photos.length;
    const { error } = await supabase.from("about_photos").insert({ url: publicUrl, ordre });
    if (error) toast.error("Erreur insertion");
    else { toast.success("Photo ajoutée"); await load(); }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleDelete(photo: AboutPhoto) {
    if (!window.confirm("Supprimer cette photo ?")) return;
    const { error } = await supabase.from("about_photos").delete().eq("id", photo.id);
    if (error) toast.error("Erreur suppression");
    else { toast.success("Photo supprimée"); setPhotos(photos.filter((p) => p.id !== photo.id)); }
  }

  async function updateCaption(id: string, caption: string) {
    await supabase.from("about_photos").update({ caption: caption || null }).eq("id", id);
    setPhotos(photos.map((p) => (p.id === id ? { ...p, caption } : p)));
  }

  async function moveUp(i: number) {
    if (i === 0) return;
    const updated = [...photos];
    [updated[i - 1], updated[i]] = [updated[i], updated[i - 1]];
    const batch = updated.map((p, idx) => supabase.from("about_photos").update({ ordre: idx }).eq("id", p.id));
    await Promise.all(batch);
    setPhotos(updated.map((p, idx) => ({ ...p, ordre: idx })));
  }

  const [showSql, setShowSql] = useState(false);

  if (loading)
    return (
      <div className="flex flex-col gap-3">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-sm" />)}
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      {/* SQL hint - masqué par défaut */}
      <div className="rounded-sm border border-foreground/10 bg-foreground/[0.02]">
        <button
          onClick={() => setShowSql(!showSql)}
          className="w-full flex items-center justify-between px-4 py-2.5 font-dm-sans text-[10px] uppercase tracking-wider text-foreground/30 hover:text-foreground/50 transition-colors"
        >
          <span>SQL de création (si table absente)</span>
          <span>{showSql ? "▲" : "▼"}</span>
        </button>
        {showSql && (
          <pre className="font-mono text-[10px] text-primary/80 bg-primary/5 rounded-sm mx-4 mb-4 p-3 overflow-x-auto whitespace-pre-wrap">{`CREATE TABLE IF NOT EXISTS public.about_photos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  url TEXT NOT NULL,
  caption TEXT,
  ordre INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.about_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read about_photos"
  ON public.about_photos FOR SELECT USING (true);
CREATE POLICY "Auth all about_photos"
  ON public.about_photos FOR ALL USING (auth.role() = 'authenticated');`}</pre>
        )}
      </div>

      <div className="flex items-center justify-between">
        <p className="font-dm-sans text-xs text-foreground/40">
          Photos de la section "Instants" - elles s'affichent dans l'ordre ci-dessous.
        </p>
        <label
          className={`cursor-pointer inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:opacity-90 transition-opacity ${uploading ? "opacity-50 pointer-events-none" : ""}`}
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? "Upload…" : "Ajouter une photo"}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </label>
      </div>

      {photos.length === 0 && (
        <div className="rounded-sm border border-dashed border-foreground/15 p-10 text-center">
          <p className="font-dm-sans text-sm text-foreground/35">
            Aucune photo - ajoutez-en une depuis le bouton ci-dessus.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {photos.map((p, i) => (
          <div key={p.id} className="rounded-sm border border-foreground/10 overflow-hidden">
            <div className="relative group">
              <img src={p.url} alt="" className="w-full object-cover max-h-52" />
              <div className="absolute top-2 left-2 right-2 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => moveUp(i)}
                  disabled={i === 0}
                  className="p-1.5 rounded-sm bg-background/80 text-foreground/50 hover:text-foreground disabled:opacity-30"
                  title="Monter"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(p)}
                  className="p-1.5 rounded-sm bg-background/80 text-foreground/50 hover:text-primary"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="p-2.5">
              <input
                className={inputCls}
                placeholder="Légende (optionnel)"
                defaultValue={p.caption ?? ""}
                onBlur={(e) => updateCaption(p.id, e.target.value)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
