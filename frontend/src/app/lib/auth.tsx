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
  freebuffEnabled: boolean
  isLoading: boolean
  /** Ask the server again who is signed in (after login, sign-up or sign-out). */
  refresh: () => Promise<AuthUser | null>
}

const AuthContext = createContext<AuthValue>({
  user: null,
  provider: null,
  freebuffEnabled: false,
  isLoading: true,
  refresh: async () => null,
})

// Both sign-in methods end in the same server session check (/api/me):
// Freebuff through its cookie, email/password through the shop's own cookie.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [provider, setProvider] = useState<AuthProviderName | null>(null)
  const [freebuffEnabled, setFreebuffEnabled] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/me', { headers: { accept: 'application/json' }, cache: 'no-store' })
      const body = (await response.json().catch(() => ({}))) as { user?: AuthUser; provider?: AuthProviderName; freebuffEnabled?: boolean }
      setFreebuffEnabled(body.freebuffEnabled === true)
      if (!response.ok || !body.user) {
        setUser(null)
        setProvider(null)
        return null
      }
      setUser(body.user)
      setProvider(body.provider ?? null)
      return body.user
    } catch {
      setUser(null)
      setProvider(null)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo(() => ({ user, provider, freebuffEnabled, isLoading, refresh }), [user, provider, freebuffEnabled, isLoading, refresh])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  return useContext(AuthContext)
}
