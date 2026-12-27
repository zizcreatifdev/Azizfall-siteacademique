import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/components/ThemeProvider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LayoutDashboard, MessageSquare, Calendar, Image, BookOpen, FileText,
  Briefcase, Users, LogOut, Moon, Sun, Menu, X, Inbox,
  FolderOpen, UserCheck, Contact2
} from "lucide-react";

// Lazy load toutes les sections pour code splitting
const MessagesSection = lazy(() => import("@/components/admin/MessagesSection").then((m) => ({ default: m.MessagesSection })));
const HeroSection = lazy(() => import("@/components/admin/HeroSection").then((m) => ({ default: m.HeroSection })));
const CoursSection = lazy(() => import("@/components/admin/CoursSection").then((m) => ({ default: m.CoursSection })));
const RechercheSectionAdmin = lazy(() => import("@/components/admin/RechercheSectionAdmin").then((m) => ({ default: m.RechercheSectionAdmin })));
const PortfolioSectionAdmin = lazy(() => import("@/components/admin/PortfolioSectionAdmin").then((m) => ({ default: m.PortfolioSectionAdmin })));
const PostesSection = lazy(() => import("@/components/admin/PostesSection").then((m) => ({ default: m.PostesSection })));
const CandidaturesSection = lazy(() => import("@/components/admin/CandidaturesSection").then((m) => ({ default: m.CandidaturesSection })));
const AProposSection = lazy(() => import("@/components/admin/AProposSection").then((m) => ({ default: m.AProposSection })));
const AgendaSection = lazy(() => import("@/components/admin/AgendaSection").then((m) => ({ default: m.AgendaSection })));
const CollaborateursSection = lazy(() => import("@/components/admin/CollaborateursSection").then((m) => ({ default: m.CollaborateursSection })));
const RdvSection = lazy(() => import("@/components/admin/RdvSection").then((m) => ({ default: m.RdvSection })));
const TachesSection = lazy(() => import("@/components/admin/TachesSection").then((m) => ({ default: m.TachesSection })));
const CRMSection = lazy(() => import("@/components/admin/CRMSection").then((m) => ({ default: m.CRMSection })));

export const Route = createFileRoute("/admin/_auth/dashboard")({
  validateSearch: (search: Record<string, unknown>) => ({
    section: (typeof search.section === "string" ? search.section : "messages") as string,
  }),
  component: Dashboard,
});

const TABS = [
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "agenda", label: "Agenda", icon: Calendar },
  { id: "hero", label: "Hero Images", icon: Image },
  { id: "cours", label: "Cours", icon: BookOpen },
  { id: "recherche", label: "Publications & Articles", icon: FileText },
  { id: "portfolio", label: "Portfolio", icon: Briefcase },
  { id: "recrutement", label: "Postes", icon: Users },
  { id: "candidatures", label: "Candidatures", icon: Inbox },
  { id: "collaborateurs", label: "Collaborateurs", icon: UserCheck },
  { id: "rdv", label: "Rendez-vous", icon: Calendar },
  { id: "taches", label: "Tâches", icon: FolderOpen },
  { id: "crm", label: "CRM", icon: Contact2 },
  { id: "acces", label: "Demandes accès", icon: UserCheck },
  { id: "apropos", label: "À propos", icon: LayoutDashboard },
];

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
    case "messages": return <Suspense fallback={<SectionFallback />}><MessagesSection /></Suspense>;
    case "hero": return <Suspense fallback={<SectionFallback />}><HeroSection /></Suspense>;
    case "cours": return <Suspense fallback={<SectionFallback />}><CoursSection /></Suspense>;
    case "recherche": return <Suspense fallback={<SectionFallback />}><RechercheSectionAdmin /></Suspense>;
    case "portfolio": return <Suspense fallback={<SectionFallback />}><PortfolioSectionAdmin /></Suspense>;
    case "recrutement": return <Suspense fallback={<SectionFallback />}><PostesSection /></Suspense>;
    case "candidatures": return <Suspense fallback={<SectionFallback />}><CandidaturesSection /></Suspense>;
    case "agenda": return <Suspense fallback={<SectionFallback />}><AgendaSection /></Suspense>;
    case "collaborateurs": return <Suspense fallback={<SectionFallback />}><CollaborateursSection /></Suspense>;
    case "rdv": return <Suspense fallback={<SectionFallback />}><RdvSection /></Suspense>;
    case "taches": return <Suspense fallback={<SectionFallback />}><TachesSection /></Suspense>;
    case "crm": return <Suspense fallback={<SectionFallback />}><CRMSection /></Suspense>;
    case "apropos": return <Suspense fallback={<SectionFallback />}><AProposSection /></Suspense>;
    default: return <Soon label={TABS.find((t) => t.id === tab)?.label ?? tab} />;
  }
}

function Dashboard() {
  const navigate = useNavigate();
  const { section: activeTab } = Route.useSearch();
  const { theme, toggle } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function setActiveTab(tab: string) {
    navigate({ to: "/admin/dashboard", search: { section: tab }, replace: true });
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/admin/login" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate({ to: "/admin/login" });
  }

  const activeLabel = TABS.find((t) => t.id === activeTab)?.label ?? "Dashboard";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-56 border-r border-foreground/10 bg-background flex flex-col transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 lg:static lg:flex`}>
        <div className="flex items-center justify-between px-4 h-14 border-b border-foreground/10 shrink-0">
          <span className="font-bebas text-xl tracking-widest text-foreground">AAF Admin</span>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-foreground/40 hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-2 flex flex-col gap-0.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => { setActiveTab(t.id); setSidebarOpen(false); }}
                className={`flex items-center gap-2.5 w-full rounded-sm px-3 py-2 font-dm-sans text-xs transition-colors ${activeTab === t.id ? "bg-primary/10 text-primary font-semibold" : "text-foreground/50 hover:bg-foreground/5 hover:text-foreground"}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {t.label}
              </button>
            );
          })}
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

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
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
