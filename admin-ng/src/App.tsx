import React, { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { Button, ConfigProvider } from '@arco-design/web-react'
import { QueryClientProvider } from '@tanstack/react-query'
import zhCN from '@arco-design/web-react/es/locale/zh-CN'
import enUS from '@arco-design/web-react/es/locale/en-US'
import { I18nProvider, useI18n } from './contexts/I18nContext'
import { SiteSettingsProvider } from './contexts/SiteSettingsContext'
import { AdminSessionProvider, useAdminSession } from './auth/AdminSessionContext'
import ForceSetupNotice from './auth/ForceSetupNotice'
import AdminErrorBoundary from './components/AdminErrorBoundary'
import AdminLayout from './layout/AdminLayout'
import { ADMIN_BASE_PATH, ADMIN_PAGES, canAccessPage } from './routes/catalog'
import {
  copyText,
  formatApiError,
  formatErrorMessage,
  stripEmbeddedSuffix,
} from './utils/errorMeta'
import { publicUrl } from './utils/publicSite'
import { queryClient } from './api/queryClient'

const PAGE_COMPONENTS: Record<string, React.LazyExoticComponent<React.ComponentType<any>>> = {
  AdminDashboard: lazy(() => import('./components/AdminDashboard')),
  AdminEpisodes: lazy(() => import('./components/AdminEpisodes')),
  AdminEpisodeTrash: lazy(() => import('./components/AdminEpisodeTrash')),
  AdminCategories: lazy(() => import('./components/AdminCategories')),
  AdminBanners: lazy(() => import('./components/AdminBanners')),
  AdminAnnouncements: lazy(() => import('./components/AdminAnnouncements')),
  AdminSiteContent: lazy(() => import('./components/AdminSiteContent')),
  AdminFriendLinks: lazy(() => import('./components/AdminFriendLinks')),
  AdminReview: lazy(() => import('./components/AdminReview')),
  AdminReports: lazy(() => import('./components/AdminReports')),
  AdminFeedback: lazy(() => import('./components/AdminFeedback')),
  AdminUsers: lazy(() => import('./components/AdminUsers')),
  AdminCreatorProfiles: lazy(() => import('./components/AdminCreatorProfiles')),
  AdminCreatorProfile: lazy(() => import('./components/AdminCreatorProfile')),
  AdminSessions: lazy(() => import('./components/AdminSessions')),
  AdminThemes: lazy(() => import('./components/AdminThemes')),
  AdminThemeReview: lazy(() => import('./components/AdminThemeReview')),
  AdminAnalytics: lazy(() => import('./components/AdminAnalytics')),
  AdminStats: lazy(() => import('./components/AdminStats')),
  AdminApiUsage: lazy(() => import('./components/AdminApiUsage')),
  AdminAuditLogs: lazy(() => import('./components/AdminAuditLogs')),
  AdminEmailSettings: lazy(() => import('./components/AdminEmailSettings')),
  AdminBackup: lazy(() => import('./components/AdminBackup')),
}

function LoadingScreen() {
  const { t } = useI18n()
  return <div className="admin-ng-loading">{t('adminNg.loading')}</div>
}

function Gate({ children }: { children: React.ReactNode }) {
  const { status, error, reload } = useAdminSession()
  const { t } = useI18n()

  if (status === 'loading') return <LoadingScreen />
  if (status === 'forbidden') {
    return (
      <div className="admin-ng-gate">
        <h2>{t('adminNg.forbiddenTitle')}</h2>
        <p>{t('adminNg.forbiddenDesc')}</p>
        <div className="admin-ng-gate-actions">
          <Button type="primary" href={publicUrl('/')}>
            {t('adminNg.backToSite')}
          </Button>
        </div>
      </div>
    )
  }
  if (status === 'error') {
    return (
      <div className="admin-ng-gate">
        <h2>{t('adminNg.errorTitle')}</h2>
        <p>{formatApiError(error, t('adminNg.errorDesc'))}</p>
        <div className="admin-ng-gate-actions">
          <Button type="primary" onClick={reload}>
            {t('adminNg.retry')}
          </Button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

function RoleRoute({ page }: { page: (typeof ADMIN_PAGES)[number] }) {
  const { admin, user } = useAdminSession()
  if (!canAccessPage(page, admin?.role)) {
    return <Navigate to="/admin-ng/dashboard" replace />
  }
  if (user?.forceEmailChange || user?.force2FASetup) {
    return <ForceSetupNotice />
  }
  const Component = PAGE_COMPONENTS[page.component]
  if (!Component) {
    return <Navigate to="/admin-ng/dashboard" replace />
  }
  return (
    <AdminErrorBoundary key={page.id}>
      <Suspense fallback={<LoadingScreen />}>
        <Component />
      </Suspense>
    </AdminErrorBoundary>
  )
}

function NotFoundPage() {
  const { t } = useI18n()
  return (
    <div className="admin-ng-gate">
      <h2>{t('adminNg.notFoundTitle')}</h2>
      <p>{t('adminNg.notFoundDesc')}</p>
      <div className="admin-ng-gate-actions">
        <Link to="/admin-ng/dashboard">
          <Button type="primary">{t('adminLayout.consoleHome')}</Button>
        </Link>
      </div>
    </div>
  )
}

function ApiErrorToast() {
  const { t } = useI18n()
  const [apiError, setApiError] = useState<{ text: string; copyable: boolean } | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const handleApiError = (event: Event) => {
      const detail = (event as CustomEvent).detail || {}
      let message = typeof detail.message === 'string' ? stripEmbeddedSuffix(detail.message) : ''
      if (!message) message = detail.messageKey ? t(detail.messageKey) : ''
      if (timerRef.current) window.clearTimeout(timerRef.current)
      const text = formatErrorMessage(detail.error, detail.ref, message)
      setApiError({ text, copyable: text !== message })
      timerRef.current = window.setTimeout(() => setApiError(null), 10000)
    }
    window.addEventListener('api-error', handleApiError)
    return () => {
      window.removeEventListener('api-error', handleApiError)
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [t])

  if (!apiError) return null
  return (
    <div className="admin-ng-toast" role="alert">
      <span>{apiError.text}</span>
      {apiError.copyable && (
        <button type="button" onClick={() => copyText(apiError.text)}>
          {t('common.copy')}
        </button>
      )}
    </div>
  )
}

function AppRoutes() {
  const { t, lang } = useI18n()
  return (
    <ConfigProvider locale={lang === 'en' ? enUS : zhCN}>
      <QueryClientProvider client={queryClient}>
        <SiteSettingsProvider>
          <AdminSessionProvider>
            <BrowserRouter>
              <Routes>
                <Route
                  path={ADMIN_BASE_PATH}
                  element={
                    <Gate>
                      <AdminLayout />
                    </Gate>
                  }
                >
                  <Route index element={<Navigate to="/admin-ng/dashboard" replace />} />
                  {ADMIN_PAGES.map((page) => (
                    <Route
                      key={page.id}
                      path={page.path.replace(`${ADMIN_BASE_PATH}/`, '')}
                      element={<RoleRoute page={page} />}
                    />
                  ))}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/admin-ng/dashboard" replace />} />
              </Routes>
            </BrowserRouter>
            <ApiErrorToast />
          </AdminSessionProvider>
        </SiteSettingsProvider>
      </QueryClientProvider>
    </ConfigProvider>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <AppRoutes />
    </I18nProvider>
  )
}
