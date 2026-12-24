import { useEffect } from "react";

import { useAuthStore } from "@/stores/auth-store";

interface AuthGateProps {
  children: React.ReactNode;
}

export function AuthGate({ children }: AuthGateProps): JSX.Element {
  const hydrated = useAuthStore((state) => state.hydrated);
  const hydrate = useAuthStore((state) => state.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Once hydrated, login and registration own their pending and retry states.
  if (!hydrated) {
    return (
      <div role="status" data-fs-surface="canvas" className="entry-page justify-center">
        <p className="text-sm text-fs-muted">Restoring your session...</p>
      </div>
    );
  }

  return <>{children}</>;
}
