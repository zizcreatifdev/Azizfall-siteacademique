import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/components/ThemeProvider";
import {
  LayoutDashboard, MessageSquare, Calendar, Image, BookOpen, FileText,
  Briefcase, BarChart3, Users, LogOut, Moon, Sun, Menu, X, Inbox,
  FolderOpen, ClipboardList, UserCheck, Contact2
} from "lucide-react";

export const Route = createFileRoute("/admin/_auth/dashboard")({
  component: Dashboard,
});

const TABS = [
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "agenda", label: "Agenda", icon: Calendar },
  { id: "hero", label: "Hero Images", icon: Image },
  { id: "cours", label: "Cours", icon: BookOpen },
  { id: "recherche", label: "Recherche", icon: FileText },
  { id: "articles", label: "Articles", icon: FileText },
  { id: "portfolio", label: "Portfolio", icon: Briefcase },
  { id: "recrutement", label: "Recrutement", icon: Users },
  { id: "candidatures", label: "Candidatures", icon: Inbox },
  { id: "collaborateurs", label: "Collaborateurs", icon: UserCheck },
  { id: "contrats", label: "Contrats", icon: ClipboardList },
  { id: "factures", label: "Factures", icon: BarChart3 },
  { id: "rdv", label: "Rendez-vous", icon: Calendar },
  { id: "taches", label: "Tâches", icon: FolderOpen },
  { id: "crm", label: "CRM", icon: Contact2 },
  { id: "acces", label: "Demandes accès", icon: UserCheck },
  { id: "apropos", label: "À propos", icon: LayoutDashboard },
];

function Dashboard() {
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const [activeTab, setActiveTab] = useState("messages");
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  const Tab = TABS.find((t) => t.id === activeTab);

  return (
    <div className="flex h-screen bg-background overflow-hidden" style={{ paddingTop: 0 }}>
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-56 border-r border-foreground/10 bg-background flex flex-col transition-transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 lg:static lg:flex`}>
        <div className="flex items-center justify-between px-4 h-14 border-b border-foreground/10 shrink-0">
          <span className="font-bebas text-xl tracking-widest text-foreground">AAF Admin</span>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-foreground/40 hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-2 flex flex-col gap-0.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => { setActiveTab(t.id); setSidebarOpen(false); }}
                className={`flex items-center gap-2.5 w-full rounded-sm px-3 py-2 font-dm-sans text-xs transition-colors ${activeTab === t.id ? "bg-primary/10 text-primary" : "text-foreground/50 hover:bg-foreground/5 hover:text-foreground"}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-foreground/10 p-3 flex items-center gap-2 shrink-0">
          <button onClick={toggle} className="rounded-sm p-1.5 text-foreground/40 hover:text-foreground transition-colors">
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-sm p-1.5 font-dm-sans text-xs text-foreground/40 hover:text-primary transition-colors">
            <LogOut className="h-3.5 w-3.5" /> Déconnexion
          </button>
        </div>
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex items-center gap-3 border-b border-foreground/10 px-4 h-14 sticky top-0 bg-background z-10">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-foreground/40 hover:text-foreground">
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-dm-sans text-sm font-semibold text-foreground">{Tab?.label ?? "Dashboard"}</h1>
        </div>
        <div className="p-6">
          <TabContent tab={activeTab} />
        </div>
      </div>
    </div>
  );
}

function TabContent({ tab }: { tab: string }) {
  return (
    <div className="font-dm-sans text-sm text-foreground/50">
      <p className="font-dm-serif text-2xl text-foreground mb-2">{TABS.find((t) => t.id === tab)?.label}</p>
      <p>Section en cours de reconstruction. Les données sont accessibles via Supabase.</p>
    </div>
  );
}
