"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

export interface User {
  name: string;
}

export interface Session {
  user: User | null;
  signIn: (name: string) => void;
  signOut: () => void;
}

const SessionContext = createContext<Session | null>(null);

// Sesión simulada: vive solo en memoria, así que recargar la página la cierra.
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const signIn = useCallback((name: string) => {
    setUser({ name: (name || "PLAYER1").toUpperCase().slice(0, 10) });
  }, []);
  const signOut = useCallback(() => setUser(null), []);

  const session = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut]);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession requiere <SessionProvider>");
  return session;
}
