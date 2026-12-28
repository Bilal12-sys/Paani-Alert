import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  AUTH_TOKEN_KEY,
  fetchMeApi,
  loginApi,
  registerApi,
  updateProfileApi,
} from '../services/api'
import type { User } from '../types'

interface RegisterExtra {
  phone?: string
  avatarUrl?: string
}

interface AuthContextValue {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isAdmin: boolean
  isAuthLoading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
    extra?: RegisterExtra,
  ) => Promise<User>
  updateProfile: (input: { name?: string; phone?: string; avatarUrl?: string }) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function clearLegacySharedStorage() {
  try {
    localStorage.removeItem('flonix-user-avatar')
    localStorage.removeItem('flonix-user-profile-meta')
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY)
    } catch {
      return null
    }
  })
  const [user, setUser] = useState<User | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState(Boolean(token))

  const clearSession = useCallback(() => {
    setToken(null)
    setUser(null)
    clearLegacySharedStorage()
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY)
    } catch {
      // Ignore storage errors
    }
  }, [])

  const saveSession = useCallback((nextToken: string, nextUser: User) => {
    clearLegacySharedStorage()
    setToken(nextToken)
    setUser(nextUser)
    try {
      localStorage.setItem(AUTH_TOKEN_KEY, nextToken)
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    if (!token) {
      setIsAuthLoading(false)
      return
    }
    let active = true
    fetchMeApi()
      .then((me) => {
        if (active) setUser(me)
      })
      .catch(() => {
        if (active) clearSession()
      })
      .finally(() => {
        if (active) setIsAuthLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, clearSession])

  const login = async (email: string, password: string): Promise<User> => {
    const data = await loginApi({ email, password })
    saveSession(data.token, data.user)
    return data.user
  }

  const register = async (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
    extra?: RegisterExtra,
  ): Promise<User> => {
    const data = await registerApi({
      name,
      email,
      password,
      confirmPassword,
      phone: extra?.phone,
      avatarUrl: extra?.avatarUrl,
    })
    saveSession(data.token, data.user)
    return data.user
  }

  const updateProfile = async (input: {
    name?: string
    phone?: string
    avatarUrl?: string
  }): Promise<User> => {
    const updated = await updateProfileApi(input)
    setUser(updated)
    return updated
  }

  const value: AuthContextValue = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isAdmin: user?.role === 'admin',
    isAuthLoading,
    login,
    register,
    updateProfile,
    logout: clearSession,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
