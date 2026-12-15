import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { authApi } from "@/api/endpoints";
import { getStoredToken, setStoredToken } from "@/api/storage";
import type { ApiBloodGroup, ApiUser } from "@/api/types";

type RegisterPayload = {
  name: string;
  phone: string;
  email?: string;
  password: string;
  role: "DONOR" | "RECIPIENT";
  city?: string;
  bloodGroup?: ApiBloodGroup;
};

type AuthContextValue = {
  user: ApiUser | null;
  token: string | null;
  loading: boolean;
  signIn: (payload: {
    phone?: string;
    email?: string;
    password: string;
  }) => Promise<ApiUser>;
  register: (payload: RegisterPayload) => Promise<ApiUser>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const stored = await getStoredToken();
    if (!stored) {
      setToken(null);
      setUser(null);
      return;
    }
    try {
      const res = await authApi.me(stored);
      setToken(stored);
      setUser(res.user);
    } catch {
      await setStoredToken(null);
      setToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshUser();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const signIn = useCallback(
    async (payload: { phone?: string; email?: string; password: string }) => {
      const res = await authApi.login(payload);
      await setStoredToken(res.token);
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await authApi.register(payload);
    await setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const signOut = useCallback(async () => {
    await setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, loading, signIn, register, signOut, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
