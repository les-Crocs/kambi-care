import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setUnauthorizedHandler } from "../../lib/api/client";
import type { LoginRequest, SessionUser } from "../../lib/api/contract";
import { queryKeys } from "../../lib/api/queryKeys";
import { tokenStorage } from "../../lib/auth/tokenStorage";
import { fetchSessionUser, login as loginRequest } from "./services/authService";

type SessionStatus = "anonymous" | "loading" | "authenticated";

interface AuthContextValue {
  status: SessionStatus;
  user: SessionUser | null;
  /** True after a 401 ended the session, so the login screen can explain why. */
  sessionExpired: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Session state. The token is the only thing persisted (see tokenStorage). The
 * user profile comes from GET /auth/me and lives in memory. Signing out clears
 * the whole query cache so no patient data stays in memory for the next user.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => tokenStorage.get());
  const [sessionExpired, setSessionExpired] = useState(false);

  const endSession = useCallback(
    (expired: boolean) => {
      tokenStorage.clear();
      setToken(null);
      setSessionExpired(expired);
      queryClient.clear();
    },
    [queryClient],
  );

  // Any 401 from an authenticated call means the token is missing, invalid or expired.
  useEffect(() => {
    setUnauthorizedHandler((path) => {
      if (path !== "/auth/login") endSession(true);
    });
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  const me = useQuery({
    queryKey: queryKeys.session,
    queryFn: ({ signal }) => fetchSessionUser(signal),
    enabled: token !== null,
    staleTime: Infinity,
    retry: false,
  });

  const login = useCallback(
    async (credentials: LoginRequest) => {
      const { token: newToken, user } = await loginRequest(credentials);
      tokenStorage.set(newToken);
      queryClient.setQueryData<SessionUser>(queryKeys.session, {
        userId: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      });
      setSessionExpired(false);
      setToken(newToken);
    },
    [queryClient],
  );

  const logout = useCallback(() => endSession(false), [endSession]);

  const value = useMemo<AuthContextValue>(() => {
    let status: SessionStatus = "anonymous";
    if (token && me.data) status = "authenticated";
    else if (token && !me.isError) status = "loading";
    return { status, user: token ? (me.data ?? null) : null, sessionExpired, login, logout };
  }, [token, me.data, me.isError, sessionExpired, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

/** The signed-in user. Use only below <RequireAuth>, where a session is guaranteed. */
export function useSessionUser(): SessionUser {
  const { user } = useAuth();
  if (!user) throw new Error("useSessionUser used outside an authenticated route");
  return user;
}
