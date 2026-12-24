import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type SettingsPageHeaderProps = {
  title: string;
  helper?: string;
  actions?: ReactNode;
  className?: string;
};

export function SettingsPageHeader({
  title,
  helper,
  actions,
  className
}: SettingsPageHeaderProps): JSX.Element {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-3 rounded-xl p-4", className)}>
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
        {helper && <p className="text-sm text-muted-foreground">{helper}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

type SettingsPanelProps = {
  title: string;
  description?: string;
  helper?: string;
  actions?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  footerClassName?: string;
};

export function SettingsPanel({
  title,
  description,
  helper,
  actions,
  children,
  footer,
  className,
  headerClassName,
  contentClassName,
  footerClassName
}: SettingsPanelProps): JSX.Element {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className={cn("flex flex-wrap items-start justify-between gap-3", headerClassName)}>
        <div className="space-y-1">
          <CardTitle className="text-lg">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
          {helper && <p className="text-xs text-muted-foreground">{helper}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </CardHeader>
      {children && <CardContent className={cn("space-y-4", contentClassName)}>{children}</CardContent>}
      {footer && (
        <div className={cn("border-t border-border/60 bg-card/60 px-6 py-3", footerClassName)}>
          {footer}
        </div>
      )}
    </Card>
  );
}

type ListRowProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  description?: ReactNode;
  leading?: ReactNode;
  actions?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
};

export function ListRow({
  title,
  subtitle,
  description,
  leading,
  actions,
  selected,
  disabled,
  onClick,
  className
}: ListRowProps): JSX.Element {
  const Component = onClick ? "button" : "div";
  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      className={cn(
        "flex w-full items-start justify-between gap-3 rounded-lg border border-border/60 bg-card/70 px-3 py-2 text-left text-sm transition-none",
        selected ? "border-primary/40 bg-primary/10 text-primary" : "text-foreground/90 hover:bg-card",
        disabled ? "cursor-not-allowed opacity-70" : "",
        onClick ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" : "",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {leading && <div className="mt-1">{leading}</div>}
        <div className="min-w-0 space-y-1">
          <div className="font-semibold text-foreground">{title}</div>
          {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
          {description && <div className="text-xs text-muted-foreground">{description}</div>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </Component>
  );
}

type StateNoticeTone = "neutral" | "loading" | "error";

type StateNoticeProps = {
  material?: boolean;
  tone?: StateNoticeTone;
  title: string;
  description?: string;
  className?: string;
};

export function StateNotice({
  material,
  tone = "neutral",
  title,
  description,
  className
}: StateNoticeProps): JSX.Element {
  if (material) {
    return (
      <div role={tone === "error" ? "alert" : "status"} className={cn("text-sm", className)}>
        <p className={tone === "error" ? "text-fs-danger" : "text-fs-ink"}>{title}</p>
        {description && <p className="text-fs-muted">{description}</p>}
      </div>
    );
  }
  const toneClass =
    tone === "error"
      ? "border-rose-300/60 text-rose-600 dark:text-rose-300"
      : tone === "loading"
        ? "border-amber-300/60 text-amber-600 dark:text-amber-300"
        : "border-border/60 text-muted-foreground";
  return (
    <div className={cn("rounded-lg border border-dashed bg-card/50 p-3 text-sm", toneClass, className)}>
      <p className="font-semibold">{title}</p>
      {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
    </div>
  );
}

export const templateInputClass = cn(
  "w-full rounded-md px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  "border border-fs-edge bg-fs-reading text-fs-ink placeholder:text-fs-muted"
);
