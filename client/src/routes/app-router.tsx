import { Scrollbars } from "@/components/ui/scrollbars";
import { Suspense, lazy, type ReactNode } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";

import { AppShell } from "@/components/layout/app-shell";
import { hasUserPermission } from "@/lib/permissions";
import { AuthGate } from "@/routes/auth-gate";
import { GuestOnlyRoute, PermissionRoute, ProtectedRoute } from "@/routes/protected-route";
import { useAuthStore } from "@/stores/auth-store";
import { useWorkspaceStore } from "@/stores/workspace-store";


const HomePage = lazy(async () => ({ default: (await import("@/pages/home-page")).HomePage }));
const BoardsPage = lazy(async () => ({ default: (await import("@/pages/boards/boards-page")).BoardsPage }));
const BoardDetailPage = lazy(async () => ({ default: (await import("@/pages/boards/board-detail-page")).BoardDetailPage }));
const FocusPage = lazy(async () => ({ default: (await import("@/pages/focus-page")).FocusPage }));
const ThreadsPage = lazy(async () => ({ default: (await import("@/pages/threads-page")).ThreadsPage }));
const SettingsPage = lazy(() => import("@/pages/settings/settings-page"));
const HelpDocsPage = lazy(async () => ({ default: (await import("@/pages/help/help-docs-page")).HelpDocsPage }));
const LoginPage = lazy(async () => ({ default: (await import("@/pages/login-page")).LoginPage }));
const RegisterPage = lazy(async () => ({ default: (await import("@/pages/register-page")).RegisterPage }));
const PrivacyPage = lazy(async () => ({ default: (await import("@/pages/legal/privacy-page")).PrivacyPage }));
const TermsPage = lazy(async () => ({ default: (await import("@/pages/legal/terms-page")).TermsPage }));
const WorkspaceCreatePage = lazy(async () => ({ default: (await import("@/pages/workspace-create-page")).WorkspaceCreatePage }));
const WorkspacePickerPage = lazy(async () => ({ default: (await import("@/pages/workspace-picker-page")).WorkspacePickerPage }));

function RouteFallback(): JSX.Element {
  return (
    <div className="flex min-h-[40vh] items-center justify-center px-6 py-12">
      <div role="status" data-fs-surface="glass" className="rounded-xl border border-fs-divider px-5 py-3 text-sm text-fs-ink">
        Loading FlowState...
      </div>
    </div>
  );
}

function WithShell(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((state) => state.active);
  if (!activeWorkspace) return <Navigate to="/workspaces" replace />;
  return (
    <ProtectedRoute>
      <AppShell key={activeWorkspace.id}>
        <Suspense fallback={<RouteFallback />}><Outlet /></Suspense>
      </AppShell>
    </ProtectedRoute>
  );
}

function HomeEntry(): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const guestWithoutDashboardAccess =
    user?.role === "guest" &&
    !hasUserPermission(user, "view_boards") &&
    !hasUserPermission(user, "view_activity_logs") &&
    !hasUserPermission(user, "send_announcements");

  if (guestWithoutDashboardAccess) {
    return <Navigate to="/focus" replace />;
  }

  return <HomePage />;
}

function GuestRoute({ children }: { children: ReactNode }): JSX.Element {
  return (
    <GuestOnlyRoute>
      <Suspense fallback={<RouteFallback />}>{children}</Suspense>
    </GuestOnlyRoute>
  );
}

function PublicRoute({ children }: { children: ReactNode }): JSX.Element {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>;
}

export function AppRouter(): JSX.Element {
  const canViewSettings = useAuthStore(state => hasUserPermission(state.user, "view_settings"));
  return (
    <AuthGate>
      <BrowserRouter>
        <Scrollbars />
        <Routes>
          <Route element={<WithShell />}>
          <Route path="/" element={<HomeEntry />} />
          <Route path="/boards" element={<PermissionRoute permission="view_boards" fallbackTo="/focus"><BoardsPage /></PermissionRoute>} />
          <Route path="/boards/:boardId" element={<PermissionRoute permission="view_boards" fallbackTo="/focus"><BoardDetailPage /></PermissionRoute>} />
          <Route path="/focus" element={<FocusPage />} />
          <Route path="/threads" element={<ThreadsPage />} />
          <Route path="/help" element={<HelpDocsPage />} />
          <Route path="/settings" element={<Navigate replace to="/settings/profile" />} />
          <Route path="/settings/profile" element={canViewSettings
            ? <PermissionRoute permission="view_settings"><SettingsPage /></PermissionRoute>
            : <SettingsPage />} />
          <Route path="/settings/general" element={<PermissionRoute permission="view_settings"><SettingsPage /></PermissionRoute>} />
          <Route path="/settings/advanced" element={<PermissionRoute permission="view_settings"><SettingsPage /></PermissionRoute>} />
          </Route>
          <Route path="/workspaces" element={<ProtectedRoute><Suspense fallback={<RouteFallback />}><WorkspacePickerPage /></Suspense></ProtectedRoute>} />
          <Route path="/workspaces/new" element={<ProtectedRoute><Suspense fallback={<RouteFallback />}><WorkspaceCreatePage /></Suspense></ProtectedRoute>} />
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
          <Route path="/privacy" element={<PublicRoute><PrivacyPage /></PublicRoute>} />
          <Route path="/terms" element={<PublicRoute><TermsPage /></PublicRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthGate>
  );
}
