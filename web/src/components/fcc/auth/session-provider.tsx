"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type SessionAccount = {
  id: string;
  kind: "admin" | "member";
  name: string;
  email: string | null;
  username: string | null;
  role: "Admin" | "Super Admin" | "Member";
  initials: string;
  statusLabel: string;
  memberId?: string;
};

type SessionState = {
  account: SessionAccount | null;
  loading: boolean;
};

const SessionContext = createContext<SessionState>({
  account: null,
  loading: true,
});

export function AuthSessionProvider({
  kind,
  children,
}: {
  kind: "admin" | "member";
  children: ReactNode;
}) {
  const [state, setState] = useState<SessionState>({
    account: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;

    fetch(`/api/auth/session?kind=${kind}`, {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        const data = (await response.json().catch(() => null)) as {
          account?: SessionAccount;
        } | null;
        return data?.account ?? null;
      })
      .then((account) => {
        if (!active) return;
        setState({ account: account ?? null, loading: false });
      })
      .catch(() => {
        if (!active) return;
        setState({ account: null, loading: false });
      });

    return () => {
      active = false;
    };
  }, [kind]);

  return (
    <SessionContext.Provider value={state}>
      {children}
    </SessionContext.Provider>
  );
}

export function useAuthSession(): SessionState {
  return useContext(SessionContext);
}
