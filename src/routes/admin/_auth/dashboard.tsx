import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/components/ThemeProvider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LayoutDashboard, MessageSquare, Calendar, BookOpen, FileText,
  Users, LogOut, Moon, Sun, Menu, X, Inbox,
  FolderOpen, Contact2, UserCheck, Globe
} from "lucide-react";

const HomeSection           = lazy(() => import("@/components/admin/HomeSection").then((m) => ({ default: m.HomeSection })));
const MessagesSection       = lazy(() => import("@/components/admin/MessagesSection").then((m) => ({ default: m.MessagesSection })));
const CoursSection          = lazy(() => import("@/components/admin/CoursSection").then((m) => ({ default: m.CoursSection })));
const RechercheSectionAdmin = lazy(() => import("@/components/admin/RechercheSectionAdmin").then((m) => ({ default: m.RechercheSectionAdmin })));
const PostesSection         = lazy(() => import("@/components/admin/PostesSection").then((m) => ({ default: m.PostesSection })));
const CandidaturesSection   = lazy(() => import("@/components/admin/CandidaturesSection").then((m) => ({ default: m.CandidaturesSection })));
const AProposSection        = lazy(() => import("@/components/admin/AProposSection").then((m) => ({ default: m.AProposSection })));
const AgendaSection         = lazy(() => import("@/components/admin/AgendaSection").then((m) => ({ default: m.AgendaSection })));
const CollaborateursSection = lazy(() => import("@/components/admin/CollaborateursSection").then((m) => ({ default: m.CollaborateursSection })));
const TachesSection         = lazy(() => import("@/components/admin/TachesSection").then((m) => ({ default: m.TachesSection })));
const CRMSection            = lazy(() => import("@/components/admin/CRMSection").then((m) => ({ default: m.CRMSection })));
const ConsultanceSection    = lazy(() => import("@/components/admin/ConsultanceSection").then((m) => ({ default: m.ConsultanceSection })));
const MerciSection          = lazy(() => import("@/components/admin/MerciSection").then((m) => ({ default: m.MerciSection })));

export const Route = createFileRoute("/admin/_auth/dashboard")({
  validateSearch: (search: Record<string, unknown>) => ({
    section: (typeof search.section === "string" ? search.section : "home") as string,
  }),
  component: Dashboard,
});

type NavItem = { id: string; label: string; icon: React.ElementType };
type TabGroup = { label?: string; items: NavItem[] };

const TAB_GROUPS: TabGroup[] = [
  {
    items: [
      { id: "home", label: "Tableau de bord", icon: LayoutDashboard },
    ],
  },
  {
    label: "Contenu",
    items: [
      { id: "cours",          label: "Cours",          icon: BookOpen },
      { id: "recherche",      label: "Publications",    icon: FileText },
      { id: "consultance",    label: "Consultance",     icon: Globe },
      { id: "agenda",         label: "Agenda",          icon: Calendar },
      { id: "collaborateurs", label: "Collaborateurs",  icon: UserCheck },
    ],
  },
  {
    label: "Engagement",
    items: [
      { id: "messages",     label: "Messages",    icon: MessageSquare },
      { id: "crm",          label: "CRM",         icon: Contact2 },
      { id: "candidatures", label: "Candidatures", icon: Inbox },
    ],
  },
  {
    label: "Postes & Projets",
    items: [
      { id: "recrutement", label: "Postes",  icon: Users },
      { id: "taches",      label: "Tâches",  icon: FolderOpen },
    ],
  },
  {
    label: "Paramètres",
    items: [
      { id: "apropos", label: "À propos", icon: LayoutDashboard },
      { id: "merci",   label: "Page Merci", icon: LayoutDashboard },
    ],
  },
];

const ALL_TABS = TAB_GROUPS.flatMap((g) => g.items);

function SectionFallback() {
  return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-sm" />)}
    </div>
  );
}

function Soon({ label }: { label: string }) {
  return (
    <div className="rounded-sm border border-dashed border-foreground/15 p-12 text-center">
      <p className="font-dm-serif text-2xl text-foreground mb-2">{label}</p>
      <p className="font-dm-sans text-sm text-foreground/35">Section disponible prochainement.</p>
    </div>
  );
}

function TabContent({ tab }: { tab: string }) {
  switch (tab) {
    case "home":           return <Suspense fallback={<SectionFallback />}><HomeSection /></Suspense>;
    case "messages":       return <Suspense fallback={<SectionFallback />}><MessagesSection /></Suspense>;
    case "cours":          return <Suspense fallback={<SectionFallback />}><CoursSection /></Suspense>;
    case "recherche":      return <Suspense fallback={<SectionFallback />}><RechercheSectionAdmin /></Suspense>;
    case "recrutement":    return <Suspense fallback={<SectionFallback />}><PostesSection /></Suspense>;
    case "candidatures":   return <Suspense fallback={<SectionFallback />}><CandidaturesSection /></Suspense>;
    case "agenda":         return <Suspense fallback={<SectionFallback />}><AgendaSection /></Suspense>;
    case "collaborateurs": return <Suspense fallback={<SectionFallback />}><CollaborateursSection /></Suspense>;
    case "taches":         return <Suspense fallback={<SectionFallback />}><TachesSection /></Suspense>;
    case "crm":            return <Suspense fallback={<SectionFallback />}><CRMSection /></Suspense>;
    case "consultance":    return <Suspense fallback={<SectionFallback />}><ConsultanceSection /></Suspense>;
    case "apropos":        return <Suspense fallback={<SectionFallback />}><AProposSection /></Suspense>;
    case "merci":          return <Suspense fallback={<SectionFallback />}><MerciSection /></Suspense>;
    default:               return <Soon label={ALL_TABS.find((t) => t.id === tab)?.label ?? tab} />;
  }
}

function Dashboard() {
  const navigate = useNavigate();
  const { section: activeTab } = Route.useSearch();
  const { theme, toggle } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  function setActiveTab(tab: string) {
    navigate({ to: "/admin/dashboard", search: { section: tab }, replace: true });
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/admin/login" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    supabase.from("messages").select("id", { count: "exact", head: true }).eq("lu", false)
      .then(({ count }) => setUnreadCount(count ?? 0));
  }, [activeTab]);

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate({ to: "/admin/login" });
  }

  const activeLabel = ALL_TABS.find((t) => t.id === activeTab)?.label ?? "Dashboard";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <aside className={`fixed inset-y-0 left-0 z-40 w-56 border-r border-foreground/10 bg-background flex flex-col transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 lg:static lg:flex`}>
        <div className="flex items-center justify-between px-4 h-14 border-b border-foreground/10 shrink-0">
          <img src="/Logo_AAF-01.svg" alt="AAF" className="h-7 w-auto" style={{ filter: "brightness(0) invert(1)" }} />
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-foreground/40 hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2">
          {TAB_GROUPS.map((group, gi) => (
            <div key={gi} className={gi > 0 ? "mt-4" : ""}>
              {group.label && (
                <p className="px-3 pb-1 font-dm-sans text-[9px] font-semibold uppercase tracking-[0.15em] text-foreground/25">
                  {group.label}
                </p>
              )}
              <div className="flex flex-col gap-0.5">
                {group.items.map((t) => {
                  const Icon = t.icon;
                  const isMessages = t.id === "messages";
                  return (
                    <button
                      key={t.id}
                      onClick={() => { setActiveTab(t.id); setSidebarOpen(false); }}
                      className={`flex items-center gap-2.5 w-full rounded-sm px-3 py-2 font-dm-sans text-xs transition-colors ${activeTab === t.id ? "bg-primary/10 text-primary font-semibold" : "text-foreground/50 hover:bg-foreground/5 hover:text-foreground"}`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="flex-1 text-left">{t.label}</span>
                      {isMessages && unreadCount > 0 && (
                        <span className="rounded-full bg-primary px-1.5 py-0.5 font-dm-sans text-[9px] font-bold text-white leading-none">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-foreground/10 p-3 flex items-center gap-2 shrink-0">
          <button onClick={toggle} title={theme === "dark" ? "Mode clair" : "Mode sombre"} className="rounded-sm p-1.5 text-foreground/40 hover:text-foreground transition-colors">
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-sm p-1.5 font-dm-sans text-xs text-foreground/40 hover:text-primary transition-colors">
            <LogOut className="h-3.5 w-3.5" /> Déconnexion
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center gap-3 border-b border-foreground/10 px-4 h-14 shrink-0 bg-background">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-foreground/40 hover:text-foreground">
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-dm-sans text-sm font-semibold text-foreground">{activeLabel}</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <TabContent tab={activeTab} />
        </div>
      </div>
    </div>
  );
}
