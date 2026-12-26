import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, MailOpen, Archive, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

type Message = { id: string; nom: string; email: string; sujet: string | null; message: string; lu: boolean | null; archive: boolean | null; created_at: string };

export function MessagesSection() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Message | null>(null);
  const [filter, setFilter] = useState<"tous" | "non_lu" | "archive">("tous");
  const [search, setSearch] = useState("");

  async function fetch() {
    const { data } = await supabase.from("messages").select("*").order("created_at", { ascending: false });
    if (data) setMessages(data as Message[]);
    setLoading(false);
  }
  useEffect(() => { fetch(); }, []);

  async function markLu(id: string, lu: boolean) {
    await supabase.from("messages").update({ lu }).eq("id", id);
    setMessages((m) => m.map((x) => x.id === id ? { ...x, lu } : x));
  }
  async function markArchive(id: string, archive: boolean) {
    await supabase.from("messages").update({ archive }).eq("id", id);
    setMessages((m) => m.map((x) => x.id === id ? { ...x, archive } : x));
  }
  async function del(id: string) {
    if (!window.confirm("Supprimer ce message ?")) return;
    await supabase.from("messages").delete().eq("id", id);
    setMessages((m) => m.filter((x) => x.id !== id));
    if (selected?.id === id) setSelected(null);
    toast.success("Message supprimé");
  }

  const filtered = messages.filter((m) => {
    if (filter === "non_lu" && m.lu) return false;
    if (filter === "archive" && !m.archive) return false;
    if (filter === "tous" && m.archive) return false;
    const q = search.toLowerCase();
    return !q || m.nom.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || (m.sujet ?? "").toLowerCase().includes(q);
  });

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* Liste */}
      <div className="lg:w-80 flex flex-col gap-3 shrink-0">
        {/* Search + filters */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground/30" />
          <input className="w-full rounded-sm border border-foreground/10 bg-background py-2 pl-8 pr-3 font-dm-sans text-xs text-foreground placeholder:text-foreground/25 outline-none focus:border-primary transition-colors" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1">
          {(["tous", "non_lu", "archive"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`flex-1 rounded-sm py-1.5 font-dm-sans text-[10px] uppercase tracking-widest transition-colors ${filter === f ? "bg-primary text-primary-foreground" : "border border-foreground/10 text-foreground/40 hover:text-foreground"}`}>
              {f === "tous" ? "Tous" : f === "non_lu" ? "Non lus" : "Archivés"}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1 overflow-y-auto">
          {loading ? [1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-sm" />) :
           filtered.length === 0 ? <p className="py-8 text-center font-dm-sans text-xs text-foreground/30">Aucun message</p> :
           filtered.map((m) => (
            <button key={m.id} onClick={() => { setSelected(m); if (!m.lu) markLu(m.id, true); }} className={`w-full text-left rounded-sm border p-3 transition-colors ${selected?.id === m.id ? "border-primary bg-primary/5" : "border-foreground/10 hover:border-foreground/20"}`}>
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className={`font-dm-sans text-xs font-semibold ${m.lu ? "text-foreground/60" : "text-foreground"}`}>{m.nom}</span>
                {!m.lu && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
              </div>
              <p className="font-dm-sans text-[10px] text-foreground/40 truncate">{m.sujet ?? "Sans objet"}</p>
              <p className="font-dm-sans text-[10px] text-foreground/25">{new Date(m.created_at).toLocaleDateString("fr-FR")}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Lecture */}
      <div className="flex-1 rounded-sm border border-foreground/10">
        {!selected ? (
          <div className="flex h-48 items-center justify-center text-foreground/20">
            <Mail className="h-8 w-8" />
          </div>
        ) : (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="font-dm-serif text-xl text-foreground">{selected.nom}</h3>
                <p className="font-dm-sans text-sm text-foreground/50">{selected.email}</p>
                <p className="font-dm-sans text-xs text-primary mt-0.5">{selected.sujet ?? "Sans objet"}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => markLu(selected.id, !selected.lu)} title={selected.lu ? "Marquer non lu" : "Marquer lu"} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground transition-colors">
                  {selected.lu ? <MailOpen className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                </button>
                <button onClick={() => markArchive(selected.id, !selected.archive)} title="Archiver" className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground transition-colors">
                  <Archive className="h-4 w-4" />
                </button>
                <button onClick={() => del(selected.id)} className="rounded-sm p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-primary transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="font-dm-sans text-sm leading-relaxed text-foreground/70 whitespace-pre-wrap">{selected.message}</p>
            <p className="mt-6 font-dm-sans text-xs text-foreground/25">{new Date(selected.created_at).toLocaleString("fr-FR")}</p>
            <a href={`mailto:${selected.email}?subject=Re: ${selected.sujet ?? ""}`} className="mt-4 inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold text-primary-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
              Répondre →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
