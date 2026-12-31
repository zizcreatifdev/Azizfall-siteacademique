import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, Eye, EyeOff, Upload } from "lucide-react";
import { toast } from "sonner";

type Consultance = {
  id: string;
  titre: string;
  description: string | null;
  photo_url: string | null;
  video_url: string | null;
  ordre: number;
  visible: boolean;
  created_at: string;
};

const inputCls =
  "rounded-sm border border-foreground/10 bg-background px-3 py-2 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors w-full";

const empty = {
  titre: "",
  description: null as string | null,
  photo_url: null as string | null,
  video_url: null as string | null,
  ordre: 0,
  visible: true,
};

export function ConsultanceSection() {
  const [items, setItems] = useState<Consultance[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  async function fetchAll() {
    const { data } = await supabase
      .from("consultances")
      .select("*")
      .order("ordre", { ascending: true });
    if (data) setItems(data as Consultance[]);
    setLoading(false);
  }
  useEffect(() => { fetchAll(); }, []);

  function openAdd() { setForm(empty); setEditId(null); setModal(true); }
  function openEdit(c: Consultance) {
    setForm({ titre: c.titre, description: c.description, photo_url: c.photo_url, video_url: c.video_url, ordre: c.ordre, visible: c.visible });
    setEditId(c.id);
    setModal(true);
  }

  function sanitize(name: string) {
    return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const path = `consultances/${Date.now()}-${sanitize(file.name)}`;
    const { error } = await supabase.storage.from("images").upload(path, file);
    if (error) { toast.error("Erreur upload : " + error.message); setUploading(false); return; }
    const { data: { publicUrl } } = supabase.storage.from("images").getPublicUrl(path);
    setForm((f) => ({ ...f, photo_url: publicUrl }));
    setUploading(false);
    toast.success("Photo uploadée");
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    const path = `consultances/video-${Date.now()}-${sanitize(file.name)}`;
    const { error } = await supabase.storage.from("images").upload(path, file, { contentType: file.type });
    if (error) { toast.error("Erreur upload vidéo : " + error.message); setUploadingVideo(false); return; }
    const { data: { publicUrl } } = supabase.storage.from("images").getPublicUrl(path);
    setForm((f) => ({ ...f, video_url: publicUrl }));
    setUploadingVideo(false);
    toast.success("Vidéo uploadée");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    if (editId) {
      const { error } = await supabase.from("consultances").update(form).eq("id", editId);
      if (error) toast.error("Erreur"); else { toast.success("Mis à jour"); setModal(false); fetchAll(); }
    } else {
      const { error } = await supabase.from("consultances").insert(form);
      if (error) toast.error("Erreur"); else { toast.success("Mission ajoutée"); setModal(false); fetchAll(); }
    }
    setSaving(false);
  }

  async function del(id: string) {
    if (!window.confirm("Supprimer cette mission ?")) return;
    await supabase.from("consultances").delete().eq("id", id);
    setItems((p) => p.filter((x) => x.id !== id));
    toast.success("Supprimé");
  }

  async function toggleVisible(c: Consultance) {
    await supabase.from("consultances").update({ visible: !c.visible }).eq("id", c.id);
    setItems((p) => p.map((x) => x.id === c.id ? { ...x, visible: !c.visible } : x));
  }

  if (loading) return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-sm" />)}
    </div>
  );

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-bebas text-3xl uppercase tracking-wider text-foreground">Consultance</h2>
          <p className="font-dm-sans text-xs text-foreground/40 mt-0.5">Communication stratégique &amp; missions</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" /> Ajouter une mission
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-sm border border-dashed border-foreground/15 p-12 text-center">
          <p className="font-dm-serif text-xl text-foreground/40">Aucune mission</p>
          <p className="font-dm-sans text-xs text-foreground/25 mt-2">
            Ajoutez votre première mission de consultance.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-4 rounded-sm border border-foreground/10 px-4 py-3 hover:border-foreground/20 transition-colors"
            >
              {c.photo_url ? (
                <img src={c.photo_url} alt="" className="h-12 w-16 rounded-sm object-cover shrink-0" />
              ) : (
                <div className="h-12 w-16 rounded-sm bg-foreground/5 shrink-0 flex items-center justify-center">
                  <Upload className="h-4 w-4 text-foreground/20" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-dm-serif text-base text-foreground truncate">{c.titre}</p>
                {c.description && (
                  <p className="font-dm-sans text-xs text-foreground/40 truncate mt-0.5">{c.description}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleVisible(c)}
                  title={c.visible ? "Masquer" : "Afficher"}
                  className="rounded-sm p-1.5 text-foreground/30 hover:text-foreground transition-colors"
                >
                  {c.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  onClick={() => openEdit(c)}
                  className="rounded-sm p-1.5 text-foreground/30 hover:text-foreground transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => del(c.id)}
                  className="rounded-sm p-1.5 text-foreground/30 hover:text-primary transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={(e) => e.target === e.currentTarget && setModal(false)}
        >
          <div className="w-full max-w-lg rounded-sm border border-foreground/10 bg-background p-6 overflow-y-auto max-h-[90vh]">
            <h3 className="font-bebas text-2xl uppercase tracking-wider text-foreground mb-5">
              {editId ? "Modifier la mission" : "Nouvelle mission"}
            </h3>
            <form onSubmit={save} className="flex flex-col gap-4">
              <div>
                <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/40 block mb-1.5">
                  Titre *
                </label>
                <input
                  className={inputCls}
                  required
                  value={form.titre}
                  onChange={(e) => setForm((f) => ({ ...f, titre: e.target.value }))}
                  placeholder="Ex : Délégation Sénégal - Conférence ONU Eau, Abu Dhabi"
                />
              </div>
              <div>
                <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/40 block mb-1.5">
                  Description
                </label>
                <textarea
                  className={inputCls + " resize-none"}
                  rows={5}
                  value={form.description ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value || null }))}
                  placeholder="Décrivez la mission, le contexte, votre rôle..."
                />
              </div>
              <div>
                <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/40 block mb-1.5">
                  Vidéo (teaser fichier ou lien YouTube)
                </label>
                {form.video_url && !form.video_url.includes("youtube") && !form.video_url.includes("youtu.be") && (
                  <video src={form.video_url} className="w-full rounded-sm mb-2 max-h-32 object-cover" muted />
                )}
                <div className="flex flex-col gap-2">
                  <input ref={videoRef} type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} />
                  <button
                    type="button"
                    onClick={() => videoRef.current?.click()}
                    disabled={uploadingVideo}
                    className="inline-flex items-center gap-2 rounded-sm border border-foreground/15 px-4 py-2 font-dm-sans text-xs text-foreground/50 hover:border-foreground/30 hover:text-foreground transition-colors disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingVideo ? "Upload en cours..." : form.video_url && !form.video_url.includes("youtube") ? "Changer le teaser" : "Uploader un teaser vidéo"}
                  </button>
                  <input
                    className={inputCls}
                    value={form.video_url?.includes("youtube") || form.video_url?.includes("youtu.be") ? form.video_url : ""}
                    onChange={(e) => setForm((f) => ({ ...f, video_url: e.target.value || null }))}
                    placeholder="Ou lien YouTube https://youtu.be/..."
                  />
                </div>
              </div>
              <div>
                <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/40 block mb-1.5">
                  Photo
                </label>
                {form.photo_url && (
                  <img src={form.photo_url} alt="" className="h-32 w-full object-cover rounded-sm mb-2" />
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-2 rounded-sm border border-foreground/15 px-4 py-2 font-dm-sans text-xs text-foreground/50 hover:border-foreground/30 hover:text-foreground transition-colors disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Upload en cours..." : form.photo_url ? "Changer la photo" : "Uploader une photo"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-dm-sans text-xs uppercase tracking-wider text-foreground/40 block mb-1.5">
                    Ordre d'affichage
                  </label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.ordre}
                    onChange={(e) => setForm((f) => ({ ...f, ordre: Number(e.target.value) }))}
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.visible}
                      onChange={(e) => setForm((f) => ({ ...f, visible: e.target.checked }))}
                      className="accent-primary"
                    />
                    <span className="font-dm-sans text-sm text-foreground/60">Visible sur le site</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors disabled:opacity-50"
                >
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </button>
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="rounded-sm border border-foreground/15 px-5 py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-foreground/40 hover:text-foreground transition-colors"
                >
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
