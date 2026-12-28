import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const RichTextEditor = lazy(() => import("./RichTextEditor"));

type MerciConfig = {
  id: string;
  remerciements: string | null;
  image1_url: string | null;
  image1_label: string | null;
  image2_url: string | null;
  image2_label: string | null;
};

const inputCls =
  "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

export function MerciSection() {
  const [config, setConfig] = useState<MerciConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    remerciements: "",
    image1_url: "",
    image1_label: "",
    image2_url: "",
    image2_label: "",
  });
  const [uploading1, setUploading1] = useState(false);
  const [uploading2, setUploading2] = useState(false);
  const ref1 = useRef<HTMLInputElement>(null);
  const ref2 = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase
      .from("merci_config")
      .select("*")
      .single()
      .then(({ data }) => {
        if (data) {
          const d = data as MerciConfig;
          setConfig(d);
          setForm({
            remerciements: d.remerciements ?? "",
            image1_url: d.image1_url ?? "",
            image1_label: d.image1_label ?? "",
            image2_url: d.image2_url ?? "",
            image2_label: d.image2_label ?? "",
          });
        }
        setLoading(false);
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      remerciements: form.remerciements || null,
      image1_url: form.image1_url || null,
      image1_label: form.image1_label || null,
      image2_url: form.image2_url || null,
      image2_label: form.image2_label || null,
    };
    if (config) {
      const { error } = await supabase.from("merci_config").update(payload).eq("id", config.id);
      if (error) toast.error("Erreur : " + error.message);
      else toast.success("Page Merci mise a jour");
    } else {
      const { data, error } = await supabase.from("merci_config").insert(payload).select().single();
      if (error) toast.error("Erreur : " + error.message);
      else { setConfig(data as MerciConfig); toast.success("Page Merci creee"); }
    }
    setSaving(false);
  }

  async function upload(
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 1 | 2,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    slot === 1 ? setUploading1(true) : setUploading2(true);
    const path = `merci/${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
    const { error: upErr } = await supabase.storage.from("images").upload(path, file, { upsert: false });
    if (upErr) {
      toast.error("Erreur upload : " + upErr.message);
      slot === 1 ? setUploading1(false) : setUploading2(false);
      return;
    }
    const { data: { publicUrl } } = supabase.storage.from("images").getPublicUrl(path);
    const field = slot === 1 ? "image1_url" : "image2_url";
    setForm((f) => ({ ...f, [field]: publicUrl }));
    if (config) {
      const { error } = await supabase.from("merci_config").update({ [field]: publicUrl }).eq("id", config.id);
      if (error) toast.error("Upload OK mais erreur sauvegarde");
      else toast.success(`Image ${slot} enregistree`);
    }
    slot === 1 ? setUploading1(false) : setUploading2(false);
    if (slot === 1 && ref1.current) ref1.current.value = "";
    if (slot === 2 && ref2.current) ref2.current.value = "";
  }

  function removeImage(slot: 1 | 2) {
    const field = slot === 1 ? "image1_url" : "image2_url";
    setForm((f) => ({ ...f, [field]: "" }));
  }

  if (loading)
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 rounded-sm" />)}
      </div>
    );

  return (
    <div className="max-w-2xl">
      {/* SQL */}
      <div className="mb-6 rounded-sm border border-foreground/10 bg-primary/5 p-4">
        <p className="font-dm-sans text-[10px] text-foreground/40 uppercase tracking-widest mb-2">SQL a executer dans Supabase (une seule fois)</p>
        <pre className="font-mono text-[10px] text-primary/80 overflow-x-auto whitespace-pre-wrap">{`CREATE TABLE IF NOT EXISTS public.merci_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  remerciements TEXT,
  image1_url TEXT,
  image1_label TEXT,
  image2_url TEXT,
  image2_label TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.merci_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read merci_config"
  ON public.merci_config FOR SELECT USING (true);
CREATE POLICY "Auth all merci_config"
  ON public.merci_config FOR ALL USING (auth.role() = 'authenticated');`}</pre>
      </div>

      <form onSubmit={save} className="flex flex-col gap-6">
        {/* Texte */}
        <div>
          <label className="block mb-1 font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">
            Texte de remerciements
          </label>
          <p className="font-dm-sans text-[10px] text-foreground/25 mb-1.5">
            Affiche en italique sur la page /merci - mentionne Olivier Lopez ici
          </p>
          <Suspense fallback={<Skeleton className="h-40 rounded-sm" />}>
            <RichTextEditor
              content={form.remerciements}
              onChange={(html) => setForm({ ...form, remerciements: html })}
            />
          </Suspense>
        </div>

        {/* Images */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {([1, 2] as const).map((slot) => {
            const url = slot === 1 ? form.image1_url : form.image2_url;
            const labelField = slot === 1 ? "image1_label" : "image2_label";
            const labelValue = slot === 1 ? form.image1_label : form.image2_label;
            const uploading = slot === 1 ? uploading1 : uploading2;
            const ref = slot === 1 ? ref1 : ref2;
            return (
              <div key={slot} className="flex flex-col gap-2">
                <label className="font-dm-sans text-xs text-foreground/50 uppercase tracking-widest">
                  Image {slot}{slot === 1 ? " - Remerciements" : " - Page de garde"}
                </label>
                <div className="relative rounded-sm border border-dashed border-foreground/15 bg-foreground/[0.02] overflow-hidden aspect-[3/4] flex items-center justify-center">
                  {url ? (
                    <>
                      <img src={url} alt="" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => removeImage(slot)}
                        className="absolute top-2 right-2 p-1 rounded-sm bg-background/80 text-foreground/40 hover:text-primary transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <label className={`cursor-pointer flex flex-col items-center gap-2 p-6 ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                      <Upload className="h-5 w-5 text-foreground/25" />
                      <span className="font-dm-sans text-xs text-foreground/30">
                        {uploading ? "Upload..." : "Ajouter une image"}
                      </span>
                      <input
                        ref={ref}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => upload(e, slot)}
                      />
                    </label>
                  )}
                </div>
                <input
                  className={inputCls}
                  placeholder="Legende (optionnel)"
                  value={labelValue}
                  onChange={(e) => setForm({ ...form, [labelField]: e.target.value })}
                />
              </div>
            );
          })}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-sm bg-primary px-8 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50 transition-colors"
          >
            {saving ? "Enregistrement..." : "Enregistrer la page Merci"}
          </button>
        </div>
      </form>
    </div>
  );
}
