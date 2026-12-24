import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";
import { useLocation } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { SettingsPageHeader, SettingsPanel, StateNotice, ListRow, templateInputClass } from "@/components/ui/templates";
import { createBugReport, getBugReportSummary, listAdminBugReports, listMyBugReports, updateBugReportStatus } from "@/lib/bug-reports-api";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { useAuthStore } from "@/stores/auth-store";
import type { BugReportStatus, BugReportSummary } from "@/types/bug-report";

const ADMIN_FILTERS: Array<BugReportStatus | "all"> = ["all", "open", "triaged", "closed"];

function formatTimestamp(value: string): string {
  return new Date(value).toLocaleString();
}

function getReporterLabel(report: BugReportSummary): string {
  return report.reporter.displayName || report.reporter.username || report.reporter.name || report.reporter.email;
}


export function AdvancedSettingsPage() {
  const workspace = useWorkspaceStore(state => state.active);
  const user = useAuthStore(state => state.user);
  return <Support key={[workspace?.id, user?.id, user?.role, workspace?.role].join("/")} admin={workspace?.role === "admin" && user?.role === "admin"} workspace={workspace?.name ?? "Workspace"} />;
}

function Support({workspace,admin: isAdmin}: {workspace: string; admin:boolean}): JSX.Element {
  const user = useAuthStore((state) => state.user);

  const location = useLocation();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<"idle" | "submitting" | "done">("idle");

  const [myReports, setMyReports] = useState<BugReportSummary[]>([]);
  const [myReportsStatus, setMyReportsStatus] = useState<"loading" | "ready" | "error">("loading");
  const [myReportsError, setMyReportsError] = useState<string | null>(null);

  const [adminReports, setAdminReports] = useState<BugReportSummary[]>([]);
  const [adminFilter, setAdminFilter] = useState<BugReportStatus | "all">("open");
  const [adminStatus, setAdminStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [openCount, setOpenCount] = useState<number | null>(null);

  const reportPath = location.pathname;
  const request = useRef(0);
  const mounted = useRef(false);
  const [updating, setUpdating] = useState(false);

  const loadMine = async (): Promise<void> => {
    setMyReportsStatus("loading");
    setMyReportsError(null);
    try {
      const [mine, summary] = await Promise.all([listMyBugReports(), getBugReportSummary()]);
      setMyReports(mine);
      setOpenCount(summary.openCount);
      setMyReportsStatus("ready");
    } catch (error) {
      setMyReportsStatus("error");
      setMyReportsError(error instanceof Error ? error.message : "Failed to load your bug reports.");
    }
  };

  const loadAdmin = async (): Promise<void> => {
    if (!isAdmin || !mounted.current) return;
    const id = ++request.current;
    setAdminStatus("loading");
    setAdminError(null);
    try {
      const response = await listAdminBugReports(adminFilter);
      if (id !== request.current) return;
      setAdminReports(response.items);
      setOpenCount(response.openCount);
      setAdminStatus("ready");
    } catch (error) {
      if (id !== request.current) return;
      setAdminStatus("error");
      setAdminError(error instanceof Error ? error.message : "Failed to load team bug reports.");
    }
  };

  useEffect(() => {
    mounted.current = true;
    void loadMine();
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    void loadAdmin();
  }, [isAdmin, adminFilter]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (submitState === "submitting") return;
    if (title.trim().length < 4) {
      setFormError("Please add a short title with at least 4 characters.");
      return;
    }

    if (message.trim().length < 10) {
      setFormError("Please describe the bug in at least 10 characters.");
      return;
    }

    setFormError(null);
    setSubmitState("submitting");

    try {
      await createBugReport({
        title: title.trim(),
        message: message.trim(),
        pagePath: reportPath
      });
      if (!mounted.current) return;
      setTitle("");
      setMessage("");
      setSubmitState("done");
      await loadMine();
      if (isAdmin) {
        await loadAdmin();
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Failed to submit bug report.");
      setSubmitState("idle");
      return;
    }


  };

  const onStatusChange = async (reportId: string, status: BugReportStatus): Promise<void> => {
    if (!isAdmin || updating) return;
    setUpdating(true);
    try {
      await updateBugReportStatus(reportId, status);
      if (mounted.current) await Promise.all([loadMine(), loadAdmin()]);
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : "Failed to update bug report status.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div data-fs-surface="canvas" className="settings-page support-settings">
      <SettingsPageHeader
        title="Support"
        helper={workspace + " · " + (user?.email ?? user?.name ?? "Your account")}
        actions={isAdmin && openCount !== null ? (
          <div className="rounded-full bg-fs-action/10 px-3 py-1 text-xs font-medium text-fs-action">
            {openCount} open {openCount === 1 ? "report" : "reports"}
          </div>
        ) : undefined}
      />

      <SettingsPanel
        title="Report a bug"
        description="Leave out passwords and private links."
      >
        <form onSubmit={onSubmit}>
          <label htmlFor="report-title">Title</label>
          <input id="report-title" disabled={submitState === "submitting"}
            className={templateInputClass}
            placeholder="Short issue title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (submitState === "done") setSubmitState("idle");
              if (formError) setFormError(null);
            }}
            maxLength={200}
          />
          <label htmlFor="report-details">Details</label>
          <textarea id="report-details" disabled={submitState === "submitting"}
            className={`${templateInputClass} min-h-[88px]`}
            placeholder="What happened, what you expected, and how to reproduce it."
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              if (submitState === "done") setSubmitState("idle");
              if (formError) setFormError(null);
            }}
            maxLength={4000}
          />

          {formError && <StateNotice tone="error" title="Could not submit bug report" description={formError} />}
          {submitState === "done" && <StateNotice title="Bug report sent" description="Your report is now visible in the internal bug inbox." />}

          <div className="flex items-center justify-end">
            <Button material type="submit" disabled={updating || submitState === "submitting"} className="gap-2">
              <Send className="h-4 w-4" />
              {submitState === "submitting" ? "Sending..." : "Send report"}
            </Button>
          </div>
        </form>
      </SettingsPanel>

      <details className="support-history">
        <summary>Your recent reports</summary>
        {myReportsStatus === "loading" ? (
          <StateNotice tone="loading" title="Loading your reports" description="Pulling the latest items from the bug inbox." />
        ) : myReportsStatus === "error" ? (
          <StateNotice tone="error" title="Unable to load your reports" description={myReportsError ?? undefined} />
        ) : myReports.length === 0 ? (
          <StateNotice title="No reports yet" description="Once you send a bug report, it will appear here with its current status." />
        ) : (
          <div className="space-y-3">
            {myReports.map((report) => (
              <ListRow
                key={report.id}
                title={report.title}
                subtitle={`${report.status.toUpperCase()} • ${formatTimestamp(report.createdAt)}`}
                description={report.message}
                leading={report.status === "closed" ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <AlertCircle className="h-4 w-4 text-amber-500" />}
                className="items-start"
              />
            ))}
          </div>
        )}
      </details>

      {isAdmin && (
        <details className="support-history">
          <summary>Team bug inbox</summary>
        <SettingsPanel
          title="Reports"
          actions={
            <div className="flex flex-wrap gap-2">
              {ADMIN_FILTERS.map((filter) => (
                <Button material
                  key={filter} disabled={updating || submitState === "submitting"} aria-pressed={adminFilter === filter}
                  type="button"
                  variant={adminFilter === filter ? "default" : "secondary"}
                  size="sm"
                  onClick={() => setAdminFilter(filter)}
                >
                  {filter === "all" ? "All" : filter[0].toUpperCase() + filter.slice(1)}
                </Button>
              ))}
            </div>
          }
        >
            {adminError && adminStatus !== "error" && <p role="alert">{adminError}</p>}
            {adminStatus === "loading" ? (
            <StateNotice tone="loading" title="Loading team reports" description="Refreshing the internal bug inbox." />
          ) : adminStatus === "error" ? (
            <StateNotice tone="error" title="Unable to load team reports" description={adminError ?? undefined} />
          ) : adminReports.length === 0 ? (
            <StateNotice title="No reports in this view" description="Change the filter or wait for new reports to arrive." />
          ) : (
            <div className="space-y-3">
              {adminReports.map((report) => (
                <div key={report.id} className="rounded-xl border border-border/60 bg-card/70 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">{report.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {getReporterLabel(report)} • {report.reporter.role} • {formatTimestamp(report.createdAt)}
                      </p>
                      {report.pagePath && (
                        <p className="text-xs text-muted-foreground">Page: {report.pagePath.split(/[?#]/)[0]}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(["open", "triaged", "closed"] as BugReportStatus[]).map((status) => (
                        <Button material
                          key={status} disabled={updating || submitState === "submitting" || report.status === status} aria-pressed={report.status === status}
                          type="button"
                          size="sm"
                          variant={report.status === status ? "default" : "secondary"}
                          onClick={() => {
                            void onStatusChange(report.id, status);
                          }}
                        >
                          {status[0].toUpperCase() + status.slice(1)}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{report.message}</p>
                </div>
              ))}
            </div>
          )}
        </SettingsPanel>
        </details>
      )}


    </div>
  );
}
