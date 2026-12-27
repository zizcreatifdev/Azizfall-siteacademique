import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, X, Search, Users, MessageSquare, CalendarDays, Phone, Mail, Briefcase, GraduationCap, Newspaper, UserCheck, Pencil, Trash2, Download, Building2 } from "lucide-react";
import { toast } from "sonner";

// ── Types ─────────────────────────────────────────────────────────────────────

type Contact = {
  id: string; nom: string; prenom: string | null; email: string | null;
  organisation: string | null; role: string; statut: string; source: string;
  notes: string | null; created_at: string; updated_at: string;
};
type Interaction = { id: string; contact_id: string; type: string; date: string; notes: string | null; created_at: string };
type PipelineItem = { id: string; contact_id: string | null; titre: string; type: string; statut: string; notes: string | null; date_echeance: string | null; created_at: string };

// ── Constants ─────────────────────────────────────────────────────────────────

const ROLES = ["etudiant", "collegue", "collaborateur", "recruteur", "journaliste", "autre"] as const;
const STATUTS_CONTACT = ["actif", "vip", "inactif"] as const;
const INTERACTION_TYPES = ["message_site", "email", "reunion", "appel", "autre"] as const;
const PIPELINE_TYPES = ["collaboration", "recrutement", "conference", "encadrement"] as const;
const PIPELINE_STATUTS = ["prospect", "en_cours", "gagne", "perdu"] as const;

const ROLE_INFO: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  etudiant:      { label: "Étudiant",      color: "bg-blue-500/15 text-blue-400",   icon: <GraduationCap className="h-3 w-3" /> },
  collegue:      { label: "Collègue",      color: "bg-purple-500/15 text-purple-400", icon: <UserCheck className="h-3 w-3" /> },
  collaborateur: { label: "Collaborateur", color: "bg-green-500/15 text-green-400",  icon: <Users className="h-3 w-3" /> },
  recruteur:     { label: "Recruteur",     color: "bg-amber-500/15 text-amber-400",  icon: <Briefcase className="h-3 w-3" /> },
  journaliste:   { label: "Journaliste",   color: "bg-orange-500/15 text-orange-400", icon: <Newspaper className="h-3 w-3" /> },
  autre:         { label: "Autre",         color: "bg-foreground/8 text-foreground/40", icon: <Users className="h-3 w-3" /> },
};
const STATUT_INFO: Record<string, { label: string; color: string }> = {
  actif:   { label: "Actif",   color: "bg-green-500/15 text-green-400" },
  vip:     { label: "VIP",     color: "bg-yellow-400/15 text-yellow-400" },
  inactif: { label: "Inactif", color: "bg-foreground/8 text-foreground/30" },
};
const SOURCE_LABEL: Record<string, string> = {
  manuel:        "Manuel",
  contact_form:  "Formulaire contact",
  cours_download:"Téléchargement cours",
  cal_rdv:       "Cal.com",
};
const INTER_LABEL: Record<string, string> = {
  message_site: "Message site", email: "Email", reunion: "Réunion", appel: "Appel", autre: "Autre",
};
const PIPELINE_TYPE_INFO: Record<string, { label: string; color: string }> = {
  collaboration: { label: "Collaboration",  color: "bg-blue-500/15 text-blue-400" },
  recrutement:   { label: "Recrutement",    color: "bg-amber-500/15 text-amber-400" },
  conference:    { label: "Conférence",     color: "bg-purple-500/15 text-purple-400" },
  encadrement:   { label: "Encadrement",    color: "bg-green-500/15 text-green-400" },
};
const PIPELINE_STATUT_INFO: Record<string, { label: string; color: string; bg: string }> = {
  prospect: { label: "Prospect",  color: "text-foreground/60", bg: "bg-foreground/[0.03] border-foreground/10" },
  en_cours: { label: "En cours",  color: "text-amber-400",    bg: "bg-amber-500/5 border-amber-500/15" },
  gagne:    { label: "Gagné",     color: "text-green-400",    bg: "bg-green-500/5 border-green-500/15" },
  perdu:    { label: "Perdu",     color: "text-red-400",      bg: "bg-red-500/5 border-red-500/15" },
};

const SQL = `-- Exécuter dans Supabase → SQL Editor
CREATE TABLE IF NOT EXISTS public.crm_contacts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nom TEXT NOT NULL,
  prenom TEXT,
  email TEXT UNIQUE,
  organisation TEXT,
  role TEXT DEFAULT 'autre',
  statut TEXT DEFAULT 'actif',
  source TEXT DEFAULT 'manuel',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.crm_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_contacts" ON public.crm_contacts FOR ALL USING (auth.role() = 'authenticated');

CREATE TABLE IF NOT EXISTS public.crm_interactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  contact_id UUID REFERENCES public.crm_contacts(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'message_site',
  date TIMESTAMPTZ DEFAULT now(),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.crm_interactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_interactions" ON public.crm_interactions FOR ALL USING (auth.role() = 'authenticated');

CREATE TABLE IF NOT EXISTS public.crm_pipeline (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  contact_id UUID REFERENCES public.crm_contacts(id) ON DELETE SET NULL,
  titre TEXT NOT NULL,
  type TEXT DEFAULT 'collaboration',
  statut TEXT DEFAULT 'prospect',
  notes TEXT,
  date_echeance DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE public.crm_pipeline ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_pipeline" ON public.crm_pipeline FOR ALL USING (auth.role() = 'authenticated');

-- Triggers d'import automatique
CREATE OR REPLACE FUNCTION public.crm_import_from_message()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.crm_contacts (nom, email, source, notes)
  VALUES (NEW.nom, NEW.email, 'contact_form', SUBSTRING(NEW.message, 1, 500))
  ON CONFLICT (email) DO UPDATE SET updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_crm_message ON public.messages;
CREATE TRIGGER trg_crm_message
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.crm_import_from_message();

CREATE OR REPLACE FUNCTION public.crm_import_from_telechargement()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.email IS NOT NULL THEN
    INSERT INTO public.crm_contacts (nom, prenom, email, organisation, source)
    VALUES (NEW.nom, NEW.prenom, NEW.email, NEW.universite, 'cours_download')
    ON CONFLICT (email) DO UPDATE SET
      updated_at = now(),
      organisation = COALESCE(EXCLUDED.organisation, public.crm_contacts.organisation);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_crm_telechargement ON public.cours_telechargements;
CREATE TRIGGER trg_crm_telechargement
  AFTER INSERT ON public.cours_telechargements
  FOR EACH ROW EXECUTE FUNCTION public.crm_import_from_telechargement();

NOTIFY pgrst, 'reload schema';`;

const inputCls = "w-full rounded-sm border border-foreground/15 bg-transparent px-3 py-2.5 font-dm-sans text-sm text-foreground placeholder:text-foreground/25 focus:border-primary focus:outline-none transition-colors";

function fmt(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}
function fmtShort(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function CRMSection() {
  const [tab, setTab] = useState<"contacts" | "pipeline" | "import">("contacts");
  const [sqlNeeded, setSqlNeeded] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      {sqlNeeded && (
        <div className="rounded-sm border border-red-500/20 bg-red-500/5 p-5">
          <p className="font-dm-sans text-sm font-semibold text-red-400 mb-2">Migrations SQL requises</p>
          <pre className="font-mono text-[10px] text-primary/80 bg-primary/5 rounded-sm p-3 overflow-x-auto whitespace-pre-wrap">{SQL}</pre>
        </div>
      )}
      <div className="flex gap-1 border-b border-foreground/10">
        {([["contacts", "Contacts"], ["pipeline", "Pipeline"], ["import", "Import"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest transition-colors border-b-2 -mb-px ${tab === id ? "border-primary text-primary" : "border-transparent text-foreground/40 hover:text-foreground"}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === "contacts" && <ContactsTab onSqlError={() => setSqlNeeded(true)} />}
      {tab === "pipeline" && <PipelineTab onSqlError={() => setSqlNeeded(true)} />}
      {tab === "import" && <ImportTab onSqlError={() => setSqlNeeded(true)} />}
    </div>
  );
}

// ── Contacts Tab ──────────────────────────────────────────────────────────────

function ContactsTab({ onSqlError }: { onSqlError: () => void }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Contact | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("tous");
  const [statutFilter] = useState("tous");
  const [modal, setModal] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("crm_contacts").select("*").order("updated_at", { ascending: false });
    if (error?.message.includes("does not exist")) { onSqlError(); return; }
    if (data) setContacts(data as Contact[]);
    setLoading(false);
  }, [onSqlError]);

  useEffect(() => { load(); }, [load]);

  const filtered = contacts.filter((c) => {
    if (roleFilter !== "tous" && c.role !== roleFilter) return false;
    if (statutFilter !== "tous" && c.statut !== statutFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return [c.nom, c.prenom, c.email, c.organisation].some((f) => f?.toLowerCase().includes(q));
    }
    return true;
  });

  async function del(id: string) {
    if (!confirm("Supprimer ce contact ?")) return;
    await supabase.from("crm_contacts").delete().eq("id", id);
    setContacts((p) => p.filter((x) => x.id !== id));
    if (selected?.id === id) setSelected(null);
    toast.success("Contact supprimé");
  }

  if (loading) return <div className="flex flex-col gap-2">{[1,2,3,4].map((i) => <Skeleton key={i} className="h-14 rounded-sm" />)}</div>;

  return (
    <div className="flex gap-0 h-[calc(100vh-280px)] min-h-[500px]">
      {/* Left list */}
      <div className={`flex flex-col border-r border-foreground/10 ${selected ? "w-80 shrink-0" : "flex-1"} overflow-hidden`}>
        {/* Toolbar */}
        <div className="flex flex-col gap-2 p-3 border-b border-foreground/8">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground/25" />
              <input className="w-full rounded-sm border border-foreground/10 bg-transparent pl-8 pr-3 py-1.5 font-dm-sans text-xs text-foreground placeholder:text-foreground/25 focus:outline-none focus:border-primary transition-colors"
                placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button onClick={() => { setModal(true); }}
              className="inline-flex items-center gap-1 rounded-sm bg-primary px-3 py-1.5 font-dm-sans text-xs font-semibold text-white hover:bg-primary/85 transition-colors shrink-0">
              <Plus className="h-3.5 w-3.5" /> Nouveau
            </button>
          </div>
          <div className="flex gap-1 flex-wrap">
            {["tous", ...ROLES].map((r) => (
              <button key={r} onClick={() => setRoleFilter(r)}
                className={`rounded-full px-2 py-0.5 font-dm-sans text-[10px] transition-colors capitalize ${roleFilter === r ? "bg-primary text-white" : "bg-foreground/5 text-foreground/40 hover:bg-foreground/10"}`}>
                {r === "tous" ? "Tous" : ROLE_INFO[r]?.label ?? r}
              </button>
            ))}
          </div>
        </div>

        {/* Count */}
        <div className="px-3 py-2 border-b border-foreground/5">
          <p className="font-dm-sans text-[10px] text-foreground/30">{filtered.length} contact{filtered.length !== 1 ? "s" : ""}</p>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-6 text-center font-dm-sans text-sm text-foreground/25">Aucun contact</p>
          ) : filtered.map((c) => {
            const ri = ROLE_INFO[c.role] ?? ROLE_INFO.autre;
            const si = STATUT_INFO[c.statut] ?? STATUT_INFO.actif;
            return (
              <div key={c.id} onClick={() => setSelected(c === selected ? null : c)}
                className={`flex items-center gap-3 px-3 py-3 cursor-pointer border-b border-foreground/5 hover:bg-foreground/[0.02] transition-colors ${selected?.id === c.id ? "bg-primary/5 border-l-2 border-l-primary" : ""}`}>
                <div className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center ${ri.color}`}>
                  {ri.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-dm-sans text-sm font-medium text-foreground truncate">
                    {[c.prenom, c.nom].filter(Boolean).join(" ")}
                  </p>
                  <p className="font-dm-sans text-[11px] text-foreground/40 truncate">{c.email ?? c.organisation ?? "—"}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`rounded-sm px-1.5 py-0.5 font-dm-sans text-[9px] font-semibold uppercase ${si.color}`}>{si.label}</span>
                  <span className="font-dm-sans text-[9px] text-foreground/20">{fmtShort(c.created_at)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right detail panel */}
      {selected && (
        <ContactDetail
          contact={selected}
          onClose={() => setSelected(null)}
          onUpdate={(c) => { setSelected(c); setContacts((p) => p.map((x) => x.id === c.id ? c : x)); }}
          onDelete={() => del(selected.id)}
        />
      )}

      {/* New contact modal */}
      {modal && <ContactModal onClose={() => setModal(false)} onSaved={(c) => { setContacts((p) => [c, ...p]); setModal(false); setSelected(c); }} />}
    </div>
  );
}

// ── Contact Detail ────────────────────────────────────────────────────────────

function ContactDetail({ contact, onClose, onUpdate, onDelete }: {
  contact: Contact; onClose: () => void;
  onUpdate: (c: Contact) => void; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...contact });
  const [saving, setSaving] = useState(false);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [newInter, setNewInter] = useState({ type: "email" as string, notes: "", date: new Date().toISOString().slice(0, 10) });
  const [addingInter, setAddingInter] = useState(false);

  useEffect(() => {
    setForm({ ...contact });
    supabase.from("crm_interactions").select("*").eq("contact_id", contact.id).order("date", { ascending: false }).then(({ data }) => {
      if (data) setInteractions(data as Interaction[]);
    });
  }, [contact]);

  async function save() {
    setSaving(true);
    const payload = { nom: form.nom, prenom: form.prenom || null, email: form.email || null, organisation: form.organisation || null, role: form.role, statut: form.statut, notes: form.notes || null, updated_at: new Date().toISOString() };
    const { data, error } = await supabase.from("crm_contacts").update(payload).eq("id", contact.id).select().single();
    if (error) toast.error(error.message);
    else { onUpdate(data as Contact); setEditing(false); toast.success("Contact mis à jour"); }
    setSaving(false);
  }

  async function addInteraction() {
    if (!newInter.notes.trim()) return;
    const { data, error } = await supabase.from("crm_interactions").insert({ contact_id: contact.id, type: newInter.type, date: new Date(newInter.date).toISOString(), notes: newInter.notes }).select().single();
    if (error) toast.error(error.message);
    else { setInteractions((p) => [data as Interaction, ...p]); setNewInter({ type: "email", notes: "", date: new Date().toISOString().slice(0, 10) }); setAddingInter(false); toast.success("Interaction ajoutée"); }
  }

  async function delInteraction(id: string) {
    await supabase.from("crm_interactions").delete().eq("id", id);
    setInteractions((p) => p.filter((x) => x.id !== id));
  }

  const ri = ROLE_INFO[contact.role] ?? ROLE_INFO.autre;

  return (
    <div className="flex-1 overflow-y-auto flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between p-5 border-b border-foreground/10 sticky top-0 bg-card z-10">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-full flex items-center justify-center ${ri.color} shrink-0`}>{ri.icon}</div>
          <div>
            <p className="font-dm-serif text-xl text-foreground">{[contact.prenom, contact.nom].filter(Boolean).join(" ")}</p>
            <p className="font-dm-sans text-xs text-foreground/40">{SOURCE_LABEL[contact.source] ?? contact.source} · {fmt(contact.created_at)}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={() => setEditing(!editing)} className="rounded-sm p-2 text-foreground/30 hover:text-foreground hover:bg-foreground/5">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={onDelete} className="rounded-sm p-2 text-foreground/30 hover:text-red-400 hover:bg-red-500/5">
            <Trash2 className="h-4 w-4" />
          </button>
          <button onClick={onClose} className="rounded-sm p-2 text-foreground/30 hover:text-foreground hover:bg-foreground/5">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-6">
        {/* Info */}
        {editing ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <input className={inputCls} placeholder="Prénom" value={form.prenom ?? ""} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
              <input className={inputCls} placeholder="Nom *" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            </div>
            <input type="email" className={inputCls} placeholder="Email" value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className={inputCls} placeholder="Organisation" value={form.organisation ?? ""} onChange={(e) => setForm({ ...form, organisation: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
              </select>
              <select className={inputCls} value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value })}>
                {STATUTS_CONTACT.map((s) => <option key={s} value={s}>{STATUT_INFO[s].label}</option>)}
              </select>
            </div>
            <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Notes" value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <div className="flex gap-2">
              <button onClick={save} disabled={saving} className="flex-1 rounded-sm bg-primary py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-50">{saving ? "Enregistrement…" : "Enregistrer"}</button>
              <button onClick={() => setEditing(false)} className="rounded-sm border border-foreground/10 px-4 py-2 font-dm-sans text-xs text-foreground/40">Annuler</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {contact.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-foreground/25 shrink-0" />
                <a href={`mailto:${contact.email}`} className="font-dm-sans text-sm text-primary hover:underline">{contact.email}</a>
              </div>
            )}
            {contact.organisation && (
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-foreground/25 shrink-0" />
                <span className="font-dm-sans text-sm text-foreground/70">{contact.organisation}</span>
              </div>
            )}
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 font-dm-sans text-xs font-semibold uppercase tracking-wider ${ri.color}`}>
                {ri.icon}{ROLE_INFO[contact.role]?.label ?? contact.role}
              </span>
              <span className={`rounded-sm px-2 py-1 font-dm-sans text-xs font-semibold uppercase tracking-wider ${STATUT_INFO[contact.statut]?.color}`}>
                {STATUT_INFO[contact.statut]?.label ?? contact.statut}
              </span>
            </div>
            {contact.notes && <p className="font-dm-sans text-sm text-foreground/50 leading-relaxed mt-1">{contact.notes}</p>}
          </div>
        )}

        {/* Interactions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="font-dm-sans text-xs font-semibold uppercase tracking-wider text-foreground/40">Interactions ({interactions.length})</p>
            <button onClick={() => setAddingInter(!addingInter)} className="inline-flex items-center gap-1 font-dm-sans text-xs text-primary hover:underline">
              <Plus className="h-3.5 w-3.5" /> Ajouter
            </button>
          </div>
          {addingInter && (
            <div className="rounded-sm border border-foreground/10 p-3 mb-3 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <select className={inputCls} value={newInter.type} onChange={(e) => setNewInter({ ...newInter, type: e.target.value })}>
                  {INTERACTION_TYPES.map((t) => <option key={t} value={t}>{INTER_LABEL[t]}</option>)}
                </select>
                <input type="date" className={inputCls} value={newInter.date} onChange={(e) => setNewInter({ ...newInter, date: e.target.value })} />
              </div>
              <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Notes de l'interaction *" value={newInter.notes} onChange={(e) => setNewInter({ ...newInter, notes: e.target.value })} />
              <button onClick={addInteraction} className="rounded-sm bg-primary py-1.5 font-dm-sans text-xs font-semibold text-white hover:bg-primary/85">Ajouter</button>
            </div>
          )}
          {interactions.length === 0 ? (
            <p className="font-dm-sans text-sm text-foreground/25 italic">Aucune interaction enregistrée</p>
          ) : (
            <div className="flex flex-col gap-2">
              {interactions.map((inter) => (
                <div key={inter.id} className="flex gap-3 group">
                  <div className="flex flex-col items-center">
                    <div className="h-6 w-6 rounded-full bg-foreground/8 flex items-center justify-center shrink-0">
                      <InterIcon type={inter.type} />
                    </div>
                    <div className="flex-1 w-px bg-foreground/8 mt-1" />
                  </div>
                  <div className="flex-1 pb-3 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-dm-sans text-xs font-semibold text-foreground/60">{INTER_LABEL[inter.type] ?? inter.type}</p>
                      <div className="flex items-center gap-1">
                        <span className="font-dm-sans text-[10px] text-foreground/25">{fmtShort(inter.date)}</span>
                        <button onClick={() => delInteraction(inter.id)} className="opacity-0 group-hover:opacity-100 text-foreground/20 hover:text-red-400 transition-all">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    {inter.notes && <p className="font-dm-sans text-sm text-foreground/60 mt-0.5 leading-relaxed">{inter.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InterIcon({ type }: { type: string }) {
  const cls = "h-3 w-3 text-foreground/40";
  if (type === "email") return <Mail className={cls} />;
  if (type === "reunion") return <CalendarDays className={cls} />;
  if (type === "appel") return <Phone className={cls} />;
  return <MessageSquare className={cls} />;
}

// ── Contact Modal ─────────────────────────────────────────────────────────────

function ContactModal({ onClose, onSaved }: { onClose: () => void; onSaved: (c: Contact) => void }) {
  const [form, setForm] = useState({ nom: "", prenom: "", email: "", organisation: "", role: "autre", statut: "actif", notes: "" });
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { data, error } = await supabase.from("crm_contacts").insert({ nom: form.nom, prenom: form.prenom || null, email: form.email || null, organisation: form.organisation || null, role: form.role, statut: form.statut, notes: form.notes || null, source: "manuel" }).select().single();
    if (error) toast.error(error.message.includes("unique") ? "Cet email existe déjà" : error.message);
    else { onSaved(data as Contact); toast.success("Contact créé"); }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-sm bg-card border border-border p-8 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-dm-serif text-2xl text-foreground">Nouveau contact</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-foreground/40" /></button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <input className={inputCls} placeholder="Prénom" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
            <input className={inputCls} placeholder="Nom *" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
          </div>
          <input type="email" className={inputCls} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className={inputCls} placeholder="Organisation" value={form.organisation} onChange={(e) => setForm({ ...form, organisation: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
            </select>
            <select className={inputCls} value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value })}>
              {STATUTS_CONTACT.map((s) => <option key={s} value={s}>{STATUT_INFO[s].label}</option>)}
            </select>
          </div>
          <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-50">{saving ? "Enregistrement…" : "Créer"}</button>
            <button type="button" onClick={onClose} className="rounded-sm border border-foreground/10 px-6 font-dm-sans text-xs text-foreground/40">Annuler</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Pipeline Tab ──────────────────────────────────────────────────────────────

function PipelineTab({ onSqlError }: { onSqlError: () => void }) {
  const [items, setItems] = useState<PipelineItem[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editItem, setEditItem] = useState<PipelineItem | null>(null);

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([
      supabase.from("crm_pipeline").select("*").order("updated_at", { ascending: false }),
      supabase.from("crm_contacts").select("id,nom,prenom,email").order("nom"),
    ]);
    if (p.error?.message.includes("does not exist")) { onSqlError(); return; }
    if (p.data) setItems(p.data as PipelineItem[]);
    if (c.data) setContacts(c.data as Contact[]);
    setLoading(false);
  }, [onSqlError]);

  useEffect(() => { load(); }, [load]);

  async function moveStatut(id: string, statut: string) {
    await supabase.from("crm_pipeline").update({ statut, updated_at: new Date().toISOString() }).eq("id", id);
    setItems((p) => p.map((x) => x.id === id ? { ...x, statut } : x));
  }

  async function del(id: string) {
    await supabase.from("crm_pipeline").delete().eq("id", id);
    setItems((p) => p.filter((x) => x.id !== id));
  }

  if (loading) return <div className="h-24 animate-pulse rounded-sm bg-foreground/5" />;

  const cols = PIPELINE_STATUTS.map((s) => ({ statut: s, ...PIPELINE_STATUT_INFO[s], items: items.filter((i) => i.statut === s) }));

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="font-dm-sans text-xs text-foreground/40">{items.length} opportunité{items.length !== 1 ? "s" : ""}</p>
        <button onClick={() => { setEditItem(null); setModal(true); }}
          className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 transition-colors">
          <Plus className="h-3.5 w-3.5" /> Nouvelle opportunité
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cols.map((col) => (
          <div key={col.statut} className={`rounded-sm border p-3 flex flex-col gap-2 ${col.bg}`}>
            <div className="flex items-center justify-between mb-1">
              <p className={`font-dm-sans text-xs font-semibold uppercase tracking-wider ${col.color}`}>{col.label}</p>
              <span className={`font-bebas text-xl ${col.color}`}>{col.items.length}</span>
            </div>
            {col.items.length === 0 && (
              <p className="font-dm-sans text-xs text-foreground/20 italic text-center py-4">Aucune</p>
            )}
            {col.items.map((item) => {
              const contact = contacts.find((c) => c.id === item.contact_id);
              const ti = PIPELINE_TYPE_INFO[item.type] ?? PIPELINE_TYPE_INFO.collaboration;
              const nextStatuts = PIPELINE_STATUTS.filter((s) => s !== item.statut);
              return (
                <div key={item.id} className="rounded-sm bg-card border border-foreground/8 p-3 flex flex-col gap-2 group">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-dm-sans text-sm font-medium text-foreground leading-tight">{item.titre}</p>
                    <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button onClick={() => { setEditItem(item); setModal(true); }} className="rounded p-1 text-foreground/30 hover:text-foreground hover:bg-foreground/5">
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button onClick={() => del(item.id)} className="rounded p-1 text-foreground/30 hover:text-red-400 hover:bg-red-500/5">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`rounded-sm px-1.5 py-0.5 font-dm-sans text-[9px] font-semibold uppercase ${ti.color}`}>{ti.label}</span>
                    {contact && <span className="font-dm-sans text-[10px] text-foreground/40 truncate">{[contact.prenom, contact.nom].filter(Boolean).join(" ")}</span>}
                  </div>
                  {item.date_echeance && (
                    <p className={`font-dm-sans text-[10px] ${new Date(item.date_echeance) < new Date() && item.statut !== "gagne" ? "text-red-400" : "text-foreground/30"}`}>
                      Échéance : {fmtShort(item.date_echeance)}
                    </p>
                  )}
                  {item.notes && <p className="font-dm-sans text-[11px] text-foreground/40 leading-relaxed line-clamp-2">{item.notes}</p>}
                  {/* Move buttons */}
                  <div className="flex gap-1 mt-1 border-t border-foreground/5 pt-2">
                    {nextStatuts.map((ns) => (
                      <button key={ns} onClick={() => moveStatut(item.id, ns)}
                        className={`flex-1 rounded-sm py-1 font-dm-sans text-[9px] font-semibold uppercase tracking-wider transition-colors ${PIPELINE_STATUT_INFO[ns].color} bg-foreground/5 hover:bg-foreground/10`}>
                        → {PIPELINE_STATUT_INFO[ns].label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {modal && (
        <PipelineModal
          item={editItem}
          contacts={contacts}
          onClose={() => { setModal(false); setEditItem(null); }}
          onSaved={() => { setModal(false); setEditItem(null); load(); }}
        />
      )}
    </div>
  );
}

function PipelineModal({ item, contacts, onClose, onSaved }: {
  item: PipelineItem | null; contacts: Contact[];
  onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    titre: item?.titre ?? "", type: item?.type ?? "collaboration",
    statut: item?.statut ?? "prospect", contact_id: item?.contact_id ?? "",
    notes: item?.notes ?? "", date_echeance: item?.date_echeance ?? "",
  });
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const payload = { titre: form.titre, type: form.type, statut: form.statut, contact_id: form.contact_id || null, notes: form.notes || null, date_echeance: form.date_echeance || null, updated_at: new Date().toISOString() };
    const { error } = item
      ? await supabase.from("crm_pipeline").update(payload).eq("id", item.id)
      : await supabase.from("crm_pipeline").insert(payload);
    if (error) toast.error(error.message);
    else { toast.success(item ? "Mis à jour" : "Opportunité créée"); onSaved(); }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-sm bg-card border border-border p-8 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-dm-serif text-2xl text-foreground">{item ? "Modifier" : "Nouvelle opportunité"}</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-foreground/40" /></button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <input className={inputCls} required placeholder="Titre *" value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {PIPELINE_TYPES.map((t) => <option key={t} value={t}>{PIPELINE_TYPE_INFO[t].label}</option>)}
            </select>
            <select className={inputCls} value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value })}>
              {PIPELINE_STATUTS.map((s) => <option key={s} value={s}>{PIPELINE_STATUT_INFO[s].label}</option>)}
            </select>
          </div>
          <select className={inputCls} value={form.contact_id} onChange={(e) => setForm({ ...form, contact_id: e.target.value })}>
            <option value="">Associer à un contact (optionnel)</option>
            {contacts.map((c) => <option key={c.id} value={c.id}>{[c.prenom, c.nom].filter(Boolean).join(" ")} {c.email ? `— ${c.email}` : ""}</option>)}
          </select>
          <input type="date" className={inputCls} value={form.date_echeance} onChange={(e) => setForm({ ...form, date_echeance: e.target.value })} />
          <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="flex-1 rounded-sm bg-primary py-2.5 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-50">{saving ? "Enregistrement…" : "Enregistrer"}</button>
            <button type="button" onClick={onClose} className="rounded-sm border border-foreground/10 px-6 font-dm-sans text-xs text-foreground/40">Annuler</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Import Tab ────────────────────────────────────────────────────────────────

function ImportTab({ onSqlError }: { onSqlError: () => void }) {
  const [importing, setImporting] = useState<"messages" | "downloads" | null>(null);
  const [results, setResults] = useState<{ messages?: number; downloads?: number } | null>(null);

  async function importMessages() {
    setImporting("messages");
    const { data, error } = await supabase.from("messages").select("nom, email, message");
    if (error) { toast.error(error.message); setImporting(null); return; }
    let count = 0;
    for (const m of (data ?? [])) {
      if (!m.email) continue;
      const { error: e } = await supabase.from("crm_contacts").upsert({ nom: m.nom, email: m.email, source: "contact_form", notes: m.message?.slice(0, 500) ?? null }, { onConflict: "email" });
      if (!e) count++;
    }
    if (error) onSqlError();
    setResults((r) => ({ ...r, messages: count }));
    toast.success(`${count} contact${count !== 1 ? "s" : ""} importés depuis les messages`);
    setImporting(null);
  }

  async function importDownloads() {
    setImporting("downloads");
    const { data, error } = await supabase.from("cours_telechargements").select("nom, prenom, email, universite");
    if (error) { toast.error(error.message); setImporting(null); return; }
    let count = 0;
    for (const d of (data ?? [])) {
      if (!d.email) continue;
      const { error: e } = await supabase.from("crm_contacts").upsert({ nom: d.nom ?? "Inconnu", prenom: d.prenom ?? null, email: d.email, organisation: d.universite ?? null, source: "cours_download" }, { onConflict: "email" });
      if (!e) count++;
    }
    setResults((r) => ({ ...r, downloads: count }));
    toast.success(`${count} contact${count !== 1 ? "s" : ""} importés depuis les téléchargements`);
    setImporting(null);
  }

  return (
    <div className="flex flex-col gap-6 max-w-xl">
      <div className="rounded-sm border border-foreground/10 p-6 flex flex-col gap-4">
        <div>
          <p className="font-dm-sans text-sm font-semibold text-foreground">Import automatique (triggers)</p>
          <p className="font-dm-sans text-xs text-foreground/40 mt-1 leading-relaxed">
            Une fois le SQL exécuté (affiché en haut si les tables manquent), chaque nouveau message ou téléchargement créera automatiquement un contact dans le CRM.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-sm bg-green-500/10 border border-green-500/20 px-3 py-2.5">
          <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse shrink-0" />
          <p className="font-dm-sans text-xs text-green-400">Les triggers s'activent dès que le SQL est exécuté — aucune action supplémentaire requise</p>
        </div>
      </div>

      <div className="rounded-sm border border-foreground/10 p-6 flex flex-col gap-4">
        <p className="font-dm-sans text-sm font-semibold text-foreground">Import manuel des données existantes</p>
        <p className="font-dm-sans text-xs text-foreground/40">Importer les contacts déjà présents avant l'activation des triggers.</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-sm border border-foreground/10 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              <p className="font-dm-sans text-sm font-medium text-foreground">Messages contact</p>
            </div>
            <p className="font-dm-sans text-xs text-foreground/40">Crée un contact CRM pour chaque expéditeur ayant un email.</p>
            {results?.messages !== undefined && (
              <p className="font-dm-sans text-xs text-green-400">{results.messages} contact{results.messages !== 1 ? "s" : ""} importés</p>
            )}
            <button onClick={importMessages} disabled={importing === "messages"}
              className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-50 transition-colors">
              {importing === "messages" ? "Import…" : "Importer"}
            </button>
          </div>

          <div className="rounded-sm border border-foreground/10 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Download className="h-5 w-5 text-primary" />
              <p className="font-dm-sans text-sm font-medium text-foreground">Téléchargements cours</p>
            </div>
            <p className="font-dm-sans text-xs text-foreground/40">Crée un contact CRM pour chaque étudiant ayant fourni un email.</p>
            {results?.downloads !== undefined && (
              <p className="font-dm-sans text-xs text-green-400">{results.downloads} contact{results.downloads !== 1 ? "s" : ""} importés</p>
            )}
            <button onClick={importDownloads} disabled={importing === "downloads"}
              className="rounded-sm bg-primary px-4 py-2 font-dm-sans text-xs font-semibold uppercase tracking-widest text-white hover:bg-primary/85 disabled:opacity-50 transition-colors">
              {importing === "downloads" ? "Import…" : "Importer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
