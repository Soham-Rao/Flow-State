import { useCallback, useEffect, useMemo, useState } from "react";
import { Menu, X, Layers, CircleHelp, Building2, Check, ChevronDown, LayoutDashboard, ListTodo, LogOut, MessageCircle, MessageSquareText, Settings, Timer, User } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import * as Dialog from "@radix-ui/react-dialog";
import * as MenuRoot from "@radix-ui/react-dropdown-menu";
import { MaterialConfirmDialog } from "@/components/ui/material-dialog";
import { FocusTimerAlarmManager } from "@/components/focus/focus-timer-alarm-manager";
import { hasUserPermission } from "@/lib/permissions";
import { useAuthStore } from "@/stores/auth-store";
import { useThreadSettingsStore } from "@/stores/thread-settings-store";
import { useMentionStore } from "@/stores/mentions-store";
import { usePresenceStore } from "@/stores/presence-store";
import { useSocketStore } from "@/stores/socket-store";
import { usePermissionErrorStore } from "@/stores/permission-error-store";
import { useAppFeedbackStore } from "@/stores/app-feedback-store";
import { getBugReportSummary } from "@/lib/bug-reports-api";
import { listChannelConversations, listDmConversations } from "@/lib/threads-api";
import type { PresenceUser } from "@/types/presence";
import { useWorkspaceStore } from "@/stores/workspace-store";

interface AppShellProps {
  children: React.ReactNode;
}


function getInitials(user: PresenceUser): string {
  const raw = user.displayName || user.username || user.name || user.email || "?";
  const label = raw.includes("@") ? raw.split("@")[0] : raw;
  const parts = label.trim().split(/\s+/).filter(Boolean);
  const initials = parts.slice(0, 2).map((part) => part[0]).join("");
  return initials ? initials.toUpperCase() : "?";
}
const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/boards", label: "Boards", icon: ListTodo },
  { to: "/focus", label: "Focus", icon: Timer }
];

export function AppShell({ children }: AppShellProps): JSX.Element {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const refreshCurrentUser = useAuthStore((state) => state.refreshCurrentUser);
  const status = useAuthStore((state) => state.status);
  const refreshMentions = useMentionStore((state) => state.refresh);
  const mentionCounts = useMentionStore((state) => state.counts);
  const boardMentionCount = mentionCounts?.comments ?? 0;
  const assignmentBadgeCount = mentionCounts?.assignments ?? 0;
  const threadBadgeMode = useThreadSettingsStore((state) => state.threadBadgeMode);
  const [threadCounts, setThreadCounts] = useState({ dms: 0, channels: 0 });
  const [hasChannelNavAccess, setHasChannelNavAccess] = useState(false);
  const [bugInboxCount, setBugInboxCount] = useState<number | null>(null);
  const workspacePresence = usePresenceStore((state) => state.workspace);
  const userId = user?.id;
  const connectSocket = useSocketStore((state) => state.connect);
  const disconnectSocket = useSocketStore((state) => state.disconnect);
  const subscribeThreadEvents = useSocketStore((state) => state.subscribeThreadEvents);
  const permissionErrorMessage = usePermissionErrorStore((state) => state.message);
  const clearPermissionError = usePermissionErrorStore((state) => state.clear);
  const feedbackDialog = useAppFeedbackStore((state) => state.dialog);
  const clearFeedbackDialog = useAppFeedbackStore((state) => state.clearDialog);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspace = useWorkspaceStore((state) => state.active);
  const switchWorkspace = useWorkspaceStore((state) => state.switchWorkspace);


  const refreshThreadCounts = useCallback(async (): Promise<void> => {
    if (!user) return;
    const canReadDms = hasUserPermission(user, "dm_read");
    const hasGlobalChannelRead = hasUserPermission(user, "channel_read");

    try {
      const [dmConversations, channelConversations] = await Promise.all([
        canReadDms ? listDmConversations() : Promise.resolve([]),
        listChannelConversations()
      ]);
      setHasChannelNavAccess(hasGlobalChannelRead || channelConversations.length > 0);

      const countForMode = (conversations: Array<{ unreadMentions: number; unreadReplyMentions: number; hasUnread: boolean }>) => {
        if (threadBadgeMode === "never") return 0;
        if (threadBadgeMode === "mentions") {
          return conversations.filter((conversation) =>
            (conversation.unreadMentions ?? 0) + (conversation.unreadReplyMentions ?? 0) > 0
          ).length;
        }
        return conversations.filter((conversation) =>
          Boolean(conversation.hasUnread) || (conversation.unreadMentions ?? 0) + (conversation.unreadReplyMentions ?? 0) > 0
        ).length;
      };

      setThreadCounts({
        dms: countForMode(dmConversations),
        channels: countForMode(channelConversations)
      });
    } catch {
      setHasChannelNavAccess(hasGlobalChannelRead);
    }
  }, [user, threadBadgeMode]);

  useEffect(() => {
    if (!user) return;
    void refreshCurrentUser();
    const onFocus = () => {
      void refreshCurrentUser();
    };
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      void refreshCurrentUser();
    }, 12000);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(interval);
    };
  }, [user?.id, refreshCurrentUser]);
  useEffect(() => {
    if (!user) return;
    void refreshMentions();
    void refreshThreadCounts();
    const interval = window.setInterval(() => {
      void refreshMentions();
      void refreshThreadCounts();
    }, 3000);
    return () => window.clearInterval(interval);
  }, [user, refreshMentions, refreshThreadCounts]);

  useEffect(() => {
    if (!user || user.role !== "admin") {
      setBugInboxCount(null);
      return;
    }

    const refreshBugSummary = async (): Promise<void> => {
      try {
        const summary = await getBugReportSummary();
        setBugInboxCount(summary.openCount ?? 0);
      } catch {
        // ignore
      }
    };

    void refreshBugSummary();
    const interval = window.setInterval(() => {
      void refreshBugSummary();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let timer: number | null = null;
    const unsubscribe = subscribeThreadEvents(() => {
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        void refreshThreadCounts();
      }, 250);
    });
    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      unsubscribe();
    };
  }, [user, subscribeThreadEvents, refreshThreadCounts]);

  useEffect(() => {
    if (!userId) {
      disconnectSocket();
      return;
    }

    connectSocket();
    return () => {
      disconnectSocket();
    };
  }, [userId, connectSocket, disconnectSocket]);

  const navigate = useNavigate();
  const location = useLocation();
  const isSubmitting = status === "loading";
  const canViewBoards = hasUserPermission(user, "view_boards");
  const canViewSettings = hasUserPermission(user, "view_settings");
  const canViewThreads = hasUserPermission(user, "dm_read") || hasUserPermission(user, "channel_read") || hasChannelNavAccess;
  const visibleNavItems = useMemo(() => navItems.filter((item) => {
    if (item.label === "Boards") return canViewBoards;
    if (item.label === "Dashboard") return user?.role !== "guest";
    return true;
  }), [canViewBoards, user?.role]);

  const [alarmOpen, setAlarmOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [threadsOpen, setThreadsOpen] = useState(true);
  const displayName = user?.displayName || user?.username || "Teammate";
  const roles = user?.assignedRoles?.length ? user.assignedRoles.map(role => role.name) : [user?.role];
  const activeTab = new URLSearchParams(location.search).get("tab") === "channels" ? "channels" : "dms";
  const notice = alarmOpen || permissionErrorMessage !== null || feedbackDialog !== null || logoutOpen;

  useEffect(() => { setDrawer(false); }, [location.key, notice]);
  useEffect(() => {
    if (!drawer) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const close = () => { if (wide.matches) setDrawer(false); };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, [drawer]);

  const navigation = (
    <nav aria-label="Main navigation" className="fs-nav" onClick={event => {
      if ((event.target as Element).closest("a")) setDrawer(false);
    }}>
      <div className="flex items-center justify-between pb-5">
        <Link to="/" className="flex items-center gap-2 px-2 text-lg font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-fs-action text-fs-on-action"><Layers size={19}/></span>
          FlowState
        </Link>
        {drawer && <Dialog.Close aria-label="Close navigation" className="fs-tool lg:hidden"><X size={18}/></Dialog.Close>}
      </div>
      {visibleNavItems.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} className="fs-link" to={to}>
          <Icon/>{label}
          {to === "/boards" && <span className="ml-auto flex gap-1">
            <Count value={boardMentionCount} label="mentions"/>
            <Count value={assignmentBadgeCount} label="assignments"/>
          </span>}
        </NavLink>
      ))}
      {canViewThreads && <>
        <button type="button" className="fs-group" aria-expanded={threadsOpen} onClick={() => setThreadsOpen(!threadsOpen)}>
          Threads <ChevronDown size={15} className={threadsOpen ? "" : "-rotate-90"}/>
        </button>
        {threadsOpen && (["dms","channels"] as const).map(tab => {
          const direct = tab === "dms";
          if (direct ? !hasUserPermission(user,"dm_read") : !hasChannelNavAccess && !hasUserPermission(user,"channel_read")) return null;
          return <Link key={tab} className="fs-link" to={"/threads?tab=" + tab}
            aria-current={location.pathname === "/threads" && activeTab === tab ? "page" : undefined}>
            {direct ? <MessageCircle/> : <MessageSquareText/>}{direct ? "DMs" : "Channels"}
            {threadBadgeMode !== "never" && <Count value={threadCounts[tab]} label="unread"/>}
          </Link>;
        })}
      </>}
      <p className="fs-group">Account</p>
      <NavLink className="fs-link" to={canViewSettings ? "/settings" : "/settings/profile"}>
        {canViewSettings ? <Settings/> : <User/>}{canViewSettings ? "Settings" : "Profile"}
        {canViewSettings && <Count value={bugInboxCount ?? 0} label="open reports"/>}
      </NavLink>
      <NavLink to="/help" className="fs-link mt-auto"><CircleHelp/>Help center</NavLink>
    </nav>
  );

  return (
    <>
      <FocusTimerAlarmManager onActiveChange={setAlarmOpen}/>
      <MaterialConfirmDialog open={!alarmOpen && permissionErrorMessage !== null} title="Permission denied"
        description={permissionErrorMessage ?? ""} confirmLabel="OK" showCancel={false}
        overlayClassName="z-[68]" onCancel={clearPermissionError} onConfirm={clearPermissionError}/>
      <MaterialConfirmDialog open={!alarmOpen && feedbackDialog !== null && permissionErrorMessage === null}
        title={feedbackDialog?.title ?? "Notice"} description={feedbackDialog?.description ?? ""}
        confirmLabel={feedbackDialog?.confirmLabel ?? "OK"} showCancel={false} overlayClassName="z-[67]"
        onCancel={() => { if (!feedbackDialog?.onConfirm) clearFeedbackDialog(); }} onConfirm={() => {
          const nextAction = feedbackDialog?.onConfirm;
          clearFeedbackDialog();
          nextAction?.();
        }}/>
      <MaterialConfirmDialog open={!alarmOpen && logoutOpen && !feedbackDialog && permissionErrorMessage === null}
        title="Log out of FlowState?" description="You’ll need to sign in again to access your workspaces."
        initialFocus="cancel" confirmLabel="Log out" overlayClassName="z-[66]"
        onCancel={() => setLogoutOpen(false)} onConfirm={async () => {
          setLogoutOpen(false);
          await logout();
          navigate("/login");
        }}/>
      <div data-fs-surface="canvas" className="fs-shell min-h-screen lg:pl-56">
        <aside data-fs-surface="glass" className="fixed inset-y-0 left-0 z-30 hidden w-56 overflow-y-auto border-r border-fs-divider lg:block">
          {!drawer && navigation}
        </aside>
        <main className="flex min-h-screen min-w-0 flex-col overflow-x-clip">
          <header data-fs-surface="glass" className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-1 border-b border-fs-divider px-2 sm:px-4">
            <Dialog.Root open={drawer} onOpenChange={setDrawer}>
              <Dialog.Trigger aria-label="Open navigation" className="fs-tool lg:hidden"><Menu size={20}/></Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay data-fs-surface="scrim" className="fixed inset-0 z-[62]"/>
                <Dialog.Content data-fs-surface="glass" aria-describedby={undefined}
                  className="fixed inset-y-0 left-0 z-[63] w-[min(86vw,19rem)] overflow-y-auto overscroll-contain text-fs-ink">
                  <Dialog.Title className="sr-only">Navigation</Dialog.Title>
                  {navigation}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            {activeWorkspace && <MenuRoot.Root>
              <MenuRoot.Trigger className="fs-tool min-w-0" aria-label={"Active workspace: " + activeWorkspace.name}>
                <Building2 size={17}/><span className="truncate">{activeWorkspace.name}</span><ChevronDown size={14}/>
              </MenuRoot.Trigger>
              <MenuRoot.Portal>
                <MenuRoot.Content data-fs-surface="floating" aria-label="Switch workspace" className="fs-popup" align="start" collisionPadding={8} sideOffset={6}>
                  <MenuRoot.Label>Workspaces</MenuRoot.Label>
                  <MenuRoot.RadioGroup value={activeWorkspace.id} onValueChange={id => { if (id !== activeWorkspace.id) switchWorkspace(id); }}>
                    {workspaces.map(space => <MenuRoot.RadioItem key={space.id} value={space.id}>
                      <Building2 size={16}/>{space.name}<MenuRoot.ItemIndicator className="ml-auto"><Check size={16}/></MenuRoot.ItemIndicator>
                    </MenuRoot.RadioItem>)}
                  </MenuRoot.RadioGroup>
                </MenuRoot.Content>
              </MenuRoot.Portal>
            </MenuRoot.Root>}
            <div className="ml-auto"/>
            {workspacePresence.length > 0 && <Dialog.Root>
              <Dialog.Trigger aria-label={workspacePresence.length + " online"} className="fs-tool">
                <span className="h-2 w-2 rounded-full bg-fs-success"/>{workspacePresence.length}<span className="hidden sm:inline">online</span>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay data-fs-surface="scrim" className="fixed inset-0 z-[62]"/>
                <Dialog.Content data-fs-surface="floating" aria-describedby={undefined}
                  className="fixed right-3 top-3 z-[63] max-h-[80dvh] w-[min(20rem,calc(100vw-1.5rem))] overflow-auto rounded-2xl border border-fs-divider p-3 text-fs-ink">
                  <div className="flex items-center justify-between">
                    <Dialog.Title className="px-2 text-sm font-semibold">Online now</Dialog.Title>
                    <Dialog.Close className="fs-tool" aria-label="Close online list"><X size={18}/></Dialog.Close>
                  </div>
                  <ul>
                    {workspacePresence.map(member => <li key={member.id} className="flex items-center gap-3 px-2 py-2 text-sm">
                      <span aria-hidden="true" className="fs-avatar">{getInitials(member)}</span>
                      <span className="min-w-0 break-words">{member.displayName || member.username || member.name || member.email}</span>
                    </li>)}
                  </ul>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>}
            <MenuRoot.Root>
              <MenuRoot.Trigger className="fs-tool" aria-label={"Account: " + displayName}>
                <span className="fs-avatar">{displayName.slice(0,1).toUpperCase()}</span>
                <span className="hidden max-w-40 truncate sm:block">{displayName}</span><ChevronDown size={14}/>
              </MenuRoot.Trigger>
              <MenuRoot.Portal>
                <MenuRoot.Content className="fs-popup" data-fs-surface="floating" align="end" collisionPadding={8} sideOffset={6}>
                  <MenuRoot.Label>{displayName}<span className="block font-normal capitalize">{roles.join(", ")}</span></MenuRoot.Label>
                  <MenuRoot.Item asChild><Link to="/settings/profile"><User/>Profile</Link></MenuRoot.Item>
                  {canViewSettings && <MenuRoot.Item asChild><Link to="/settings/general"><Settings/>Settings</Link></MenuRoot.Item>}
                  <MenuRoot.Item asChild><Link to="/help"><CircleHelp/>Help center</Link></MenuRoot.Item>
                  <MenuRoot.Separator className="my-1 border-t border-fs-divider"/>
                  <MenuRoot.Item disabled={isSubmitting} className="text-fs-danger" onSelect={() => setLogoutOpen(true)}><LogOut/>Log out</MenuRoot.Item>
                </MenuRoot.Content>
              </MenuRoot.Portal>
            </MenuRoot.Root>
          </header>
          <section className="min-w-0 flex-1 px-4 pb-1 pt-1.5 lg:px-6 lg:pb-2 lg:pt-2">{children}</section>
        </main>
      </div>
    </>
  );
}

function Count({value, label}: { value: number; label: string }) {
  if (!value) return null;
  return <span className="fs-count" title={value + " " + label}>{value}<span className="sr-only"> {label}</span></span>;
}
