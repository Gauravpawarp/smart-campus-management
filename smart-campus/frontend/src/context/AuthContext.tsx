import { createContext, useContext, useState, useEffect, type PropsWithChildren } from 'react';
import { apiClient, tokens, campusCode, errorMessage, sessionRejected } from '../api/client';
export type Role = 'admin' | 'hod' | 'teacher' | 'faculty' | 'student' | 'staff';
export interface User {
  id: string;
  role: Role;
  email: string;
  fullName: string;
  department?: string | null;
  studentId?: string | null;
  institutionId: string;
  instituteCode: string;
}
interface Auth {
  user: User | null;
  loading: boolean;
  sessionError: string;
  retrySession: () => void;
  login: (email: string, password: string) => Promise<User>;
  register: (data: Record<string, unknown>) => Promise<{ requiresApproval: boolean }>;
  logout: () => void;
}
const AuthContext = createContext<Auth | null>(null);
export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [attempt, setAttempt] = useState(0);
  function retrySession() {
    setLoading(true);
    setSessionError('');
    setAttempt((n) => n + 1);
  }
  useEffect(() => {
    let active = true;
    if (tokens.access())
      apiClient
        .get('/auth/me')
        .then((r) => {
          if (active) setUser(r.data.user);
        })
        .catch((e) => {
          if (!active) return;
          if (sessionRejected(e)) tokens.clear();
          else setSessionError(errorMessage(e));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    else setLoading(false);
    const clear = () => setUser(null);
    window.addEventListener('campus-logout', clear);
    return () => {
      active = false;
      window.removeEventListener('campus-logout', clear);
    };
  }, [attempt]);
  async function login(email: string, password: string) {
    const { data } = await apiClient.post('/auth/login', { email, password, instituteCode: campusCode });
    tokens.set(data.accessToken, data.refreshToken);
    setUser(data.user);
    return data.user as User;
  }
  async function register(data: Record<string, unknown>) {
    return (await apiClient.post('/auth/register', { ...data, instituteCode: campusCode })).data;
  }
  function logout() {
    tokens.clear();
    setUser(null);
  }
  return (
    <AuthContext.Provider value={{ user, loading, sessionError, retrySession, register, login, logout }}>{children}</AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('Missing authentication context');
  return value;
}
