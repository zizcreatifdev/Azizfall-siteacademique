import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LayoutDashboard, MessageSquare, Calendar, BookOpen, FileText,
  Users, LogOut, Menu, X, Inbox,
  FolderOpen, Contact2, UserCheck, Globe,
  ChevronLeft, ChevronRight, Image, Download, List,
  User, Heart,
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

export const Route = createFileRoute("/admin/_auth/dashboard")({
  validateSearch: (search: Record<string, unknown>) => ({
    section: (typeof search.section === "string" ? search.section : "home") as string,
    sub: (typeof search.sub === "string" ? search.sub : "") as string,
  }),
  component: Dashboard,
});

type NavItem = { id: string; label: string; icon: React.ElementType };
type TabGroup = { label?: string; items: NavItem[] };

const TAB_GROUPS: TabGroup[] = [
  {
    items: [{ id: "home", label: "Tableau de bord", icon: LayoutDashboard }],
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
      { id: "messages",     label: "Messages",     icon: MessageSquare },
      { id: "crm",          label: "CRM",          icon: Contact2 },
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
    ],
  },
];

const ALL_TABS = TAB_GROUPS.flatMap((g) => g.items);

const DRAWER_SECTIONS: Record<string, {
  label: string;
  icon: React.ElementType;
  default: string;
  subs: { id: string; label: string; icon: React.ElementType }[];
}> = {
  cours: {
    label: "Cours",
    icon: BookOpen,
    default: "modules",
    subs: [
      { id: "modules",         label: "Modules",          icon: BookOpen },
      { id: "listes",          label: "Listes de classe", icon: List },
      { id: "telechargements", label: "Téléchargements",  icon: Download },
    ],
  },
  apropos: {
    label: "À propos",
    icon: LayoutDashboard,
    default: "profil",
    subs: [
      { id: "profil",  label: "Profil",            icon: User },
      { id: "galerie", label: "Galerie photos",     icon: Image },
      { id: "merci",   label: "Merci & Soutenance", icon: Heart },
    ],
  },
};

function SectionFallback() {
  return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-sm" />)}
    </div>
  );
}

function TabContent({ tab, sub }: { tab: string; sub: string }) {
  const activeSub = sub || DRAWER_SECTIONS[tab]?.default || "";
  switch (tab) {
    case "home":           return <Suspense fallback={<SectionFallback />}><HomeSection /></Suspense>;
    case "messages":       return <Suspense fallback={<SectionFallback />}><MessagesSection /></Suspense>;
    case "cours":          return <Suspense fallback={<SectionFallback />}><CoursSection sub={activeSub as "modules" | "listes" | "telechargements"} /></Suspense>;
    case "recherche":      return <Suspense fallback={<SectionFallback />}><RechercheSectionAdmin /></Suspense>;
    case "recrutement":    return <Suspense fallback={<SectionFallback />}><PostesSection /></Suspense>;
    case "candidatures":   return <Suspense fallback={<SectionFallback />}><CandidaturesSection /></Suspense>;
    case "agenda":         return <Suspense fallback={<SectionFallback />}><AgendaSection /></Suspense>;
    case "collaborateurs": return <Suspense fallback={<SectionFallback />}><CollaborateursSection /></Suspense>;
    case "taches":         return <Suspense fallback={<SectionFallback />}><TachesSection /></Suspense>;
    case "crm":            return <Suspense fallback={<SectionFallback />}><CRMSection /></Suspense>;
    case "consultance":    return <Suspense fallback={<SectionFallback />}><ConsultanceSection /></Suspense>;
    case "apropos":        return <Suspense fallback={<SectionFallback />}><AProposSection sub={activeSub as "profil" | "reseaux" | "rdv" | "hero" | "galerie" | "merci"} /></Suspense>;
    default:               return null;
  }
}

function Dashboard() {
  const navigate = useNavigate();
  const { section: activeTab, sub: activeSub } = Route.useSearch();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const hasDrawer = !!DRAWER_SECTIONS[activeTab];
  const drawerConfig = DRAWER_SECTIONS[activeTab];
  const effectiveSub = activeSub || drawerConfig?.default || "";

  function setSection(section: string, sub?: string) {
    const defaultSub = DRAWER_SECTIONS[section]?.default || "";
    navigate({ to: "/admin/dashboard", search: { section, sub: sub ?? defaultSub }, replace: true });
    setSidebarOpen(false);
  }

  function setSub(sub: string) {
    navigate({ to: "/admin/dashboard", search: { section: activeTab, sub }, replace: true });
  }

  useEffect(() => {
    const { data: authSub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/admin/login" });
    });
    return () => authSub.subscription.unsubscribe();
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
    <div className="admin-light flex h-screen overflow-hidden" style={{ background: "hsl(37 18% 91%)" }}>

      {/* ── SIDEBAR ─────────────────────────────────────── */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-40 flex flex-col transition-transform duration-200",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0 lg:static lg:flex",
        ].join(" ")}
        style={{
          width: 210,
          background: "#ffffff",
          borderRight: "1px solid rgba(0,0,0,0.07)",
          boxShadow: "1px 0 8px rgba(0,0,0,0.04)",
        }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 shrink-0" style={{ height: 60, borderBottom: "1px solid rgba(0,0,0,0.07)" }}>
          <div>
            <div className="font-bebas text-xl tracking-wide" style={{ color: "#1c1c1c", lineHeight: 1 }}>AAF</div>
            <div className="font-dm-sans text-[10px] font-light tracking-wide" style={{ color: "#b0b0b0", marginTop: 2 }}>Abdoul Aziz Fall</div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden" style={{ color: "#b0b0b0" }}>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2">
          {TAB_GROUPS.map((group, gi) => (
            <div key={gi} className={gi > 0 ? "mt-4" : ""}>
              {group.label && (
                <p className="px-3 pb-1 font-dm-sans font-semibold uppercase" style={{ fontSize: 9, letterSpacing: "0.16em", color: "#b0b0b0" }}>
                  {group.label}
                </p>
              )}
              <div className="flex flex-col gap-0.5">
                {group.items.map((t) => {
                  const Icon = t.icon;
                  const isActive = activeTab === t.id;
                  const isMessages = t.id === "messages";
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSection(t.id)}
                      className="flex items-center gap-2 w-full rounded-lg px-2.5 py-2 font-dm-sans text-xs transition-colors"
                      style={{
                        background: isActive ? "rgba(230,62,42,0.08)" : "transparent",
                        color: isActive ? "#E63E2A" : "#6b6b6b",
                        fontWeight: isActive ? 500 : 400,
                      }}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" style={{ opacity: isActive ? 1 : 0.5 }} />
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

        {/* Footer */}
        <div className="shrink-0 flex items-center gap-2 px-3 py-3" style={{ borderTop: "1px solid rgba(0,0,0,0.07)" }}>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-dm-sans text-xs transition-colors hover:text-primary"
            style={{ color: "#b0b0b0" }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── DRAWER ──────────────────────────────────────── */}
      {hasDrawer && (
        <div
          className="hidden lg:flex flex-col flex-shrink-0 z-20"
          style={{
            width: 260,
            background: "#ffffff",
            borderRight: "1px solid rgba(0,0,0,0.07)",
            boxShadow: "2px 0 16px rgba(0,0,0,0.05)",
          }}
        >
          <div className="flex items-center gap-2 px-4 shrink-0" style={{ height: 60, borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
            <button
              onClick={() => setSection("home")}
              className="flex items-center justify-center rounded-lg transition-colors hover:bg-black/5"
              style={{ width: 28, height: 28, border: "1px solid rgba(0,0,0,0.08)", color: "#6b6b6b", flexShrink: 0 }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-dm-sans font-semibold text-sm flex-1" style={{ color: "#1c1c1c" }}>
              {drawerConfig.label}
            </span>
          </div>

          <div className="flex flex-col gap-2.5 p-3 flex-1 overflow-y-auto">
            {drawerConfig.subs.map((s) => {
              const SubIcon = s.icon;
              const isActiveSub = effectiveSub === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setSub(s.id)}
                  className="text-left rounded-xl overflow-hidden transition-all"
                  style={{
                    border: isActiveSub ? "1px solid rgba(230,62,42,0.25)" : "1px solid rgba(0,0,0,0.07)",
                    boxShadow: isActiveSub ? "0 2px 12px rgba(230,62,42,0.08)" : "0 1px 4px rgba(0,0,0,0.05)",
                    background: "#ffffff",
                  }}
                >
                  <div
                    className="flex items-center justify-center"
                    style={{
                      height: 72,
                      background: isActiveSub ? "rgba(230,62,42,0.05)" : "rgba(0,0,0,0.02)",
                    }}
                  >
                    <SubIcon
                      className="h-8 w-8"
                      style={{ color: isActiveSub ? "#E63E2A" : "#1c1c1c", opacity: isActiveSub ? 0.3 : 0.08 }}
                    />
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2.5">
                    <div className="flex-1">
                      <div className="font-dm-sans text-xs font-medium" style={{ color: "#1c1c1c" }}>{s.label}</div>
                    </div>
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: isActiveSub ? "#E63E2A" : "#b0b0b0" }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── MAIN ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div
          className="flex items-center gap-3 px-4 shrink-0"
          style={{
            height: 60,
            background: "#ffffff",
            borderBottom: "1px solid rgba(0,0,0,0.07)",
            boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
          }}
        >
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden" style={{ color: "#b0b0b0" }}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-1.5 font-dm-sans text-sm flex-1">
            {hasDrawer ? (
              <>
                <span style={{ color: "#b0b0b0" }}>{activeLabel}</span>
                <ChevronRight className="h-3.5 w-3.5" style={{ color: "#d0d0d0" }} />
                <span style={{ color: "#1c1c1c", fontWeight: 500 }}>
                  {drawerConfig.subs.find((s) => s.id === effectiveSub)?.label ?? effectiveSub}
                </span>
              </>
            ) : (
              <span style={{ color: "#1c1c1c", fontWeight: 500 }}>{activeLabel}</span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <TabContent tab={activeTab} sub={effectiveSub} />
        </div>
      </div>
    </div>
  );
}
