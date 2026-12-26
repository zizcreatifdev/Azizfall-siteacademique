import { createRootRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Layout } from "@/components/Layout";
import CustomCursor from "@/components/CustomCursor";
import { Toaster } from "sonner";

export const Route = createRootRoute({
  component: Root,
});

function Root() {
  const { location } = useRouterState();
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <ThemeProvider>
      <CustomCursor />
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
