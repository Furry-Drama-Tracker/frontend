import { useAdminSession } from '../auth/AdminSessionContext'

// The admin SPA does not own a login session. This thin compatibility adapter
// exposes the read-only /api/auth/me user object to shared admin components
// (currently ThemeEditorModal) without mounting the public AuthProvider.
export const useAuth = () => {
  const session = useAdminSession()
  return {
    user: session.user,
    admin: session.admin,
    logout: () => {},
  }
}

export default useAuth
