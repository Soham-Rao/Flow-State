import { Layers } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

interface PublicPageLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  workspace?: boolean;
  reading?: boolean;
  maxWidthClassName?: string;
}

function LegalFooterLinks(): JSX.Element {
  return (
    <div className="grid grid-cols-2 justify-items-center gap-x-3 sm:flex sm:flex-wrap sm:justify-center text-sm text-fs-muted">
      <Link className="inline-flex min-h-10 items-center hover:underline" to="/privacy">
        Privacy Policy
      </Link>
      <Link className="inline-flex min-h-10 items-center hover:underline" to="/terms">
        Terms of Use
      </Link>
      <Link className="inline-flex min-h-10 items-center hover:underline" to="/login">
        Sign in
      </Link>
      <Link className="inline-flex min-h-10 items-center hover:underline" to="/register">
        Create account
      </Link>
    </div>
  );
}

export function PublicPageLayout({
  title,
  description,
  children,
  workspace = false,
  reading = false,
  maxWidthClassName = "max-w-md"
}: PublicPageLayoutProps): JSX.Element {

  return (
    <main data-fs-surface="canvas" className="entry-page">
      <div className={`mx-auto w-full ${maxWidthClassName}`}>
        <div className="mb-5 flex items-center justify-center gap-2 text-lg font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-fs-action text-fs-on-action"><Layers size={19}/></span>
          FlowState
        </div>
        <div data-fs-surface="glass" className="rounded-[1.5rem] border border-fs-divider p-1.5">
          <div data-fs-surface="reading" className={`rounded-[1.15rem] px-5 py-6 sm:p-8 ${reading ? "fs-reader" : ""}`}>
            <h1 id="page-title" className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mb-6 mt-2 text-sm leading-relaxed text-fs-muted">{description}</p>
            {children}
            {reading && <a className="mt-8 inline-block" href="#page-title">Back to top ↑</a>}
          </div>
        </div>
        {!workspace && <footer className="mt-3"><LegalFooterLinks /></footer>}
      </div>
    </main>
  );
}

export function FormError({ message }: { message: string | null }) {
  const error = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) error.current?.focus();
  }, [message]);
  return message ? <p role="alert" tabIndex={-1} ref={error}
    className="fs-focus rounded-lg bg-fs-danger/10 px-3 py-2 text-sm text-fs-danger">{message}</p> : null;
}
