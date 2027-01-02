import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  MessageSquare, Calendar, Briefcase, Contact2, BookOpen,
  FileText, Users, ArrowRight, CheckSquare, TrendingUp
} from "lucide-react";

type Stats = { messagesNonLus: number; tachesActives: number; candidatures: number; contacts: number };
type RecentMessage = { id: string; nom: string | null; sujet: string | null; created_at: string; lu: boolean };

export function HomeSection() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({ messagesNonLus: 0, tachesActives: 0, candidatures: 0, contacts: 0 });
  const [recent, setRecent] = useState<RecentMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const h = new Date().getHours();
  const greeting = h < 12 ? "Bonjour" : h < 18 ? "Bonne après-midi" : "Bonsoir";
  const dateStr = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function goTo(section: string) {
    navigate({ to: "/admin/dashboard", search: { section, sub: "" }, replace: true });
  }

  useEffect(() => {
    async function load() {
      const [nonLus, taches, cands, contacts, recents] = await Promise.all([
        supabase.from("messages").select("id", { count: "exact", head: true }).eq("lu", false),
        supabase.from("taches").select("id", { count: "exact", head: true }).neq("statut", "terminee"),
        supabase.from("candidatures").select("id", { count: "exact", head: true }),
        supabase.from("crm_contacts").select("id", { count: "exact", head: true }),
        supabase.from("messages").select("id, nom, sujet, created_at, lu").order("created_at", { ascending: false }).limit(4),
      ]);
      setStats({
        messagesNonLus: nonLus.count ?? 0,
        tachesActives: taches.count ?? 0,
        candidatures: cands.count ?? 0,
        contacts: contacts.count ?? 0,
      });
      setRecent(recents.data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return (
    <div className="max-w-4xl flex flex-col gap-6 animate-pulse">
      <div className="h-12 w-48 rounded-sm bg-foreground/5" />
      <div className="grid grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-sm bg-foreground/5" />)}
      </div>
    </div>
  );

  const statCards = [
    { section: "messages",     value: stats.messagesNonLus, label: "Messages non lus", icon: MessageSquare, urgent: stats.messagesNonLus > 0 },
    { section: "taches",       value: stats.tachesActives,  label: "Tâches actives",   icon: CheckSquare,   urgent: false },
    { section: "candidatures", value: stats.candidatures,   label: "Candidatures",     icon: Briefcase,     urgent: false },
    { section: "crm",          value: stats.contacts,       label: "Contacts CRM",     icon: Contact2,      urgent: false },
  ];

  const quickLinks = [
    { id: "cours",      label: "Cours & Ressources", icon: BookOpen },
    { id: "recherche",  label: "Publications",        icon: FileText },
    { id: "agenda",     label: "Agenda",              icon: Calendar },
    { id: "portfolio",  label: "Portfolio",           icon: Briefcase },
    { id: "crm",        label: "CRM",                 icon: Users },
    { id: "apropos",    label: "Mon profil",          icon: TrendingUp },
  ];

  return (
    <div className="max-w-4xl flex flex-col gap-8">
      <div>
        <p className="font-dm-sans text-xs text-foreground/35 uppercase tracking-widest mb-1 capitalize">{dateStr}</p>
        <h1 className="font-bebas text-3xl tracking-widest text-foreground">{greeting}</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map(({ section, value, label, icon: Icon, urgent }) => (
          <button
            key={section}
            onClick={() => goTo(section)}
            className={`rounded-sm border p-4 text-left transition-all group ${urgent ? "border-primary/30 bg-primary/[0.04] hover:bg-primary/[0.07]" : "border-foreground/10 bg-foreground/[0.02] hover:border-primary/20 hover:bg-primary/[0.03]"}`}
          >
            <div className="flex items-center justify-between mb-3">
              <Icon className={`h-4 w-4 transition-colors ${urgent ? "text-primary" : "text-foreground/30 group-hover:text-primary"}`} />
              {urgent && value > 0 && (
                <span className="rounded-full bg-primary px-1.5 py-0.5 font-dm-sans text-[10px] font-bold text-white">{value}</span>
              )}
            </div>
            <div className="font-bebas text-3xl tracking-wide text-foreground">{value}</div>
            <div className="font-dm-sans text-[10px] text-foreground/40 mt-0.5 uppercase tracking-widest">{label}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="md:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <p className="font-dm-sans text-[10px] uppercase tracking-widest text-foreground/40">Messages récents</p>
            <button onClick={() => goTo("messages")} className="font-dm-sans text-[10px] text-primary hover:underline flex items-center gap-1">
              Voir tout <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {recent.length === 0 && <p className="font-dm-sans text-xs text-foreground/30 py-4">Aucun message.</p>}
            {recent.map((m) => (
              <button
                key={m.id}
                onClick={() => goTo("messages")}
                className={`flex items-center gap-3 rounded-sm border p-3 text-left transition-colors hover:bg-foreground/5 ${m.lu ? "border-foreground/8" : "border-primary/20 bg-primary/[0.03]"}`}
              >
                <div className={`h-1.5 w-1.5 rounded-full shrink-0 ${m.lu ? "bg-foreground/20" : "bg-primary"}`} />
                <div className="min-w-0 flex-1">
                  <p className="font-dm-sans text-xs font-medium text-foreground truncate">{m.nom ?? "Anonyme"}</p>
                  <p className="font-dm-sans text-[10px] text-foreground/40 truncate">{m.sujet ?? "Sans sujet"}</p>
                </div>
                <p className="font-dm-sans text-[10px] text-foreground/25 shrink-0">
                  {new Date(m.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-2">
          <p className="font-dm-sans text-[10px] uppercase tracking-widest text-foreground/40 mb-3">Accès rapide</p>
          <div className="flex flex-col gap-1.5">
            {quickLinks.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => goTo(id)}
                className="flex items-center gap-2.5 rounded-sm border border-foreground/8 px-3 py-2.5 text-left hover:border-primary/25 hover:bg-primary/[0.04] transition-all group"
              >
                <Icon className="h-3.5 w-3.5 text-foreground/30 group-hover:text-primary transition-colors shrink-0" />
                <span className="font-dm-sans text-xs text-foreground/60 group-hover:text-foreground transition-colors">{label}</span>
                <ArrowRight className="h-3 w-3 text-foreground/15 group-hover:text-primary ml-auto transition-colors" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
