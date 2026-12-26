import { createRootRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Layout } from "@/components/Layout";
import { Toaster } from "sonner";

export const Route = createRootRoute({
  component: Root,
});

function Root() {
  const { location } = useRouterState();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <ThemeProvider>
      {isAdmin ? (
        <Outlet />
      ) : (
        <Layout>
          <Outlet />
        </Layout>
      )}
      <Toaster richColors position="bottom-right" />
    </ThemeProvider>
  );
}
