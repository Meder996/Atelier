import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export interface AuthUser {
  sub: string
  email?: string
  name?: string
  picture?: string
}

export type AuthProviderName = 'freebuff' | 'password'

interface AuthValue {
  user: AuthUser | null
  provider: AuthProviderName | null
  isLoading: boolean
  /** Ask the server again who is signed in (after login, sign-up or sign-out). */
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthValue>({
  user: null,
  provider: null,
  isLoading: true,
  refresh: async () => undefined,
})

// Both sign-in methods end in the same server session check (/api/me):
// Freebuff through its cookie, email/password through the shop's own cookie.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [provider, setProvider] = useState<AuthProviderName | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/me', { headers: { accept: 'application/json' }, cache: 'no-store' })
      const body = (await response.json().catch(() => ({}))) as { user?: AuthUser; provider?: AuthProviderName }
      if (!response.ok || !body.user) {
        setUser(null)
        setProvider(null)
        return
      }
      setUser(body.user)
      setProvider(body.provider ?? null)
    } catch {
      setUser(null)
      setProvider(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo(() => ({ user, provider, isLoading, refresh }), [user, provider, isLoading, refresh])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  return useContext(AuthContext)
}
