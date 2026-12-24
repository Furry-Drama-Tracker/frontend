import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import adminApi from '../utils/adminApi'
import { buildPublicLoginUrl, currentAdminReturnUrl } from '../utils/publicSite'

export type AdminSessionStatus = 'loading' | 'ok' | 'forbidden' | 'error'

export interface AdminIdentity {
  _id?: string
  username?: string
  accountId?: string
  email?: string
  role: string
  avatar?: string
}

export interface AdminSessionValue {
  status: AdminSessionStatus
  admin: AdminIdentity | null
  user: Record<string, any> | null
  error: unknown
  reload: () => void
}

const AdminSessionContext = createContext<AdminSessionValue | null>(null)

const goToLogin = () => {
  window.location.replace(buildPublicLoginUrl(currentAdminReturnUrl()))
}

export function AdminSessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AdminSessionStatus>('loading')
  const [admin, setAdmin] = useState<AdminIdentity | null>(null)
  const [user, setUser] = useState<Record<string, any> | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    setReloadKey((value) => value + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setError(null)

    const run = async () => {
      try {
        const verifyRes = await adminApi.get('/api/admin/verify', { skipRedirect: true })
        const verifiedAdmin: AdminIdentity = verifyRes.data?.admin || verifyRes.data
        if (cancelled) return

        let me: Record<string, any> | null = null
        try {
          const meRes = await adminApi.get('/api/auth/me', { skipRedirect: true })
          me = meRes.data || null
        } catch (meError: any) {
          if (meError?.response?.status === 401 || meError?.response?.status === 419) {
            if (!cancelled) goToLogin()
            return
          }
          // Non-auth failures should not hide the verified admin session; the
          // pages fetch their own data and will surface their own errors.
          me = null
        }

        if (cancelled) return
        setAdmin(verifiedAdmin)
        setUser(me)
        setStatus('ok')
      } catch (verifyError: any) {
        if (cancelled) return
        const code = verifyError?.response?.status
        if (code === 401 || code === 419) {
          goToLogin()
          return
        }
        if (code === 403) {
          // /api/admin/verify answers 403 when an authenticated admin still has
          // to complete forced 2FA/email setup. That is not a role denial: load
          // the session user and let the UI show the guided security notice.
          const data = verifyError?.response?.data
          if (data?.force2FASetup || data?.forceEmailChange) {
            try {
              const meRes = await adminApi.get('/api/auth/me', { skipRedirect: true })
              const me = meRes.data || null
              if (cancelled) return
              setUser(me)
              setAdmin(
                me
                  ? {
                      _id: me._id,
                      username: me.username,
                      accountId: me.accountId,
                      email: me.email,
                      role: me.role,
                      avatar: me.avatar,
                    }
                  : null,
              )
              setStatus('ok')
              return
            } catch (meError: any) {
              if (cancelled) return
              if (meError?.response?.status === 401 || meError?.response?.status === 419) {
                goToLogin()
                return
              }
              setError(verifyError)
              setStatus('error')
              return
            }
          }
          setAdmin(null)
          setUser(null)
          setStatus('forbidden')
          return
        }
        setError(verifyError)
        setStatus('error')
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    if (status !== 'ok') return undefined
    const heartbeat = window.setInterval(() => {
      adminApi.post('/api/user-sessions/heartbeat', {}).catch(() => {})
    }, 5 * 60 * 1000)
    return () => window.clearInterval(heartbeat)
  }, [status])

  const value = useMemo<AdminSessionValue>(
    () => ({ status, admin, user, error, reload }),
    [status, admin, user, error, reload],
  )

  return <AdminSessionContext.Provider value={value}>{children}</AdminSessionContext.Provider>
}

export function useAdminSession() {
  const context = useContext(AdminSessionContext)
  if (!context) {
    throw new Error('useAdminSession must be used within AdminSessionProvider')
  }
  return context
}

export default AdminSessionContext
