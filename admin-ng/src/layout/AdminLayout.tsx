import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button, ConfigProvider, Dropdown, Layout, Menu } from '@arco-design/web-react'
import zhCN from '@arco-design/web-react/es/locale/zh-CN'
import enUS from '@arco-design/web-react/es/locale/en-US'
import { Refine } from '@refinedev/core'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBars, faEllipsis } from '@fortawesome/free-solid-svg-icons'
import adminApi from '../utils/adminApi'
import { assetUrl } from '../utils/apiBase'
import { clearClientData } from '../utils/clearClientData'
import { publicUrl } from '../utils/publicSite'
import { useI18n } from '../contexts/I18nContext'
import { useSiteSettings } from '../contexts/SiteSettingsContext'
import useTranslation from '../hooks/useTranslation'
import dataProvider from '../utils/refineDataProvider'
import authProvider from '../utils/refineAuthProvider'
import { useAdminSession } from '../auth/AdminSessionContext'
import { queryClient } from '../api/queryClient'
import {
  ADMIN_NAV_GROUPS,
  canAccessPage,
  findAdminPage,
} from '../routes/catalog'

import '@arco-design/web-react/es/Layout/style/index.css'
import '@arco-design/web-react/es/Menu/style/index.css'
import '@arco-design/web-react/es/Button/style/index.css'
import '@arco-design/web-react/es/Dropdown/style/index.css'
import '@arco-design/web-react/es/Card/style/index.css'
import '@arco-design/web-react/es/Tag/style/index.css'
import '@arco-design/web-react/es/Alert/style/index.css'
import '@arco-design/web-react/es/Space/style/index.css'
import '@arco-design/web-react/es/Tabs/style/index.css'
import '@arco-design/web-react/es/Input/style/index.css'
import '@arco-design/web-react/es/Select/style/index.css'
import '@arco-design/web-react/es/Table/style/index.css'
import '@arco-design/web-react/es/Pagination/style/index.css'
import '@arco-design/web-react/es/Empty/style/index.css'
import '@arco-design/web-react/es/Form/style/index.css'
import '@arco-design/web-react/es/Checkbox/style/index.css'
import '@arco-design/web-react/es/InputNumber/style/index.css'
import '@arco-design/web-react/es/Popconfirm/style/index.css'
import '@arco-design/web-react/es/Modal/style/index.css'
import '../styles/admin.css'

// Arco Pro style layout: a sticky header, a collapsible sider driven by one
// route/permission manifest, and an outlet for the active page. The visual
// tokens and menu labels intentionally match the existing admin console.
const AdminLayout = () => {
  const { t, lang } = useI18n()
  const { getLocalizedContent } = useTranslation()
  const { settings: siteSettings } = useSiteSettings()
  const { admin } = useAdminSession()
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches,
  )
  const navigate = useNavigate()
  const location = useLocation()

  // The admin console is a fixed light canvas; popups rendered into <body>
  // inherit the same token set through body.admin-light.
  useLayoutEffect(() => {
    const prevPadding = document.body.style.paddingBottom
    document.body.classList.add('admin-light')
    document.body.style.paddingBottom = '0'
    return () => {
      document.body.classList.remove('admin-light')
      document.body.style.paddingBottom = prevPadding
    }
  }, [])

  // Collapse after navigation on narrow screens so content is not squeezed.
  useEffect(() => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setCollapsed(true)
    }
  }, [location.pathname])

  useEffect(() => {
    const page = findAdminPage(location.pathname)
    const suffix = lang.charAt(0).toUpperCase() + lang.slice(1)
    const siteName =
      siteSettings?.[`browserTitle${suffix}`] ||
      siteSettings?.browserTitle ||
      getLocalizedContent(siteSettings || {}, 'siteName') ||
      t('site.defaultName')
    const pageTitle = page ? t(page.titleKey) : null
    document.title = pageTitle ? `${pageTitle} - ${siteName}` : siteName
  }, [location.pathname, siteSettings, lang, t, getLocalizedContent])

  const handleMenuClick = (key: string) => {
    navigate(key)
    if (window.matchMedia('(max-width: 900px)').matches) {
      setCollapsed(true)
    }
  }

  const handleLogout = async () => {
    try {
      await adminApi.post('/api/admin/logout', {})
    } catch {
      // The local session still has to be cleared if the call fails.
    }
    await clearClientData()
    queryClient.clear()
    window.location.replace(publicUrl('/login'))
  }

  const role = admin?.role || 'user'
  const groups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((group) => ({
        ...group,
        title: lang === 'en' ? group.en : group.zh,
        items: group.items.filter((item) => canAccessPage(item, role)),
      })).filter((group) => group.items.length > 0),
    [lang, role],
  )

  const adminName = admin?.username || admin?.accountId || t('adminLayout.adminBackend')
  const arcoLocale = lang === 'en' ? enUS : zhCN
  const selectedPath = findAdminPage(location.pathname)?.path || location.pathname

  return (
    <ConfigProvider locale={arcoLocale}>
      <Refine
        dataProvider={dataProvider as any}
        authProvider={authProvider as any}
        options={{
          syncWithLocation: false,
          disableTelemetry: true,
          warnWhenUnsavedChanges: false,
          mutationMode: 'pessimistic',
          reactQuery: { clientConfig: queryClient },
        }}
      >
        <Layout className="admin-shell admin-app">
          <Layout.Header className="admin-topbar">
            <div className="admin-topbar-left">
              <Button
                type="text"
                className="admin-icon-btn"
                onClick={() => setCollapsed((value) => !value)}
                aria-label={t('nav.menu')}
                aria-expanded={!collapsed}
                icon={<FontAwesomeIcon icon={faBars} style={{ fontSize: 16 }} aria-hidden="true" />}
              />
              <Link className="admin-brand" to="/admin-ng/dashboard">
                {siteSettings?.navLogo ? (
                  <img
                    className="admin-brand-mark"
                    src={assetUrl(siteSettings.navLogo)}
                    alt=""
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <span className="admin-brand-mark" aria-hidden="true">
                    兽
                  </span>
                )}
                <span className="admin-brand-name">
                  {getLocalizedContent(siteSettings || {}, 'siteName') || t('site.defaultName')}
                </span>
                <span className="admin-brand-sub">{t('adminLayout.adminBackend')}</span>
              </Link>
            </div>

            <div className="admin-topbar-right">
              <a className="admin-topbar-link" href={publicUrl('/')}>
                {t('adminLayout.websiteHome')}
              </a>
              <span className="admin-user" title={adminName}>
                {adminName}
              </span>
              <Button
                type="primary"
                className="admin-console-btn"
                onClick={() => navigate('/admin-ng/dashboard')}
              >
                {t('adminLayout.consoleHome')}
              </Button>
              <Dropdown
                trigger="click"
                position="br"
                droplist={
                  <Menu
                    onClickMenuItem={(key) => {
                      if (key === 'site') {
                        window.location.href = publicUrl('/')
                      } else {
                        navigate('/admin-ng/dashboard')
                      }
                    }}
                  >
                    <Menu.Item key="site">{t('adminLayout.websiteHome')}</Menu.Item>
                    <Menu.Item key="console">{t('adminLayout.consoleHome')}</Menu.Item>
                  </Menu>
                }
              >
                <Button
                  type="text"
                  className="admin-icon-btn admin-mobile-more"
                  aria-label={t('nav.more')}
                  icon={<FontAwesomeIcon icon={faEllipsis} aria-hidden="true" />}
                />
              </Dropdown>
              <Button status="danger" className="admin-logout-btn" onClick={handleLogout}>
                {t('adminLayout.logout')}
              </Button>
            </div>
          </Layout.Header>

          <Layout className="admin-body">
            <Layout.Sider
              className="admin-sider"
              width={224}
              collapsed={collapsed}
              collapsedWidth={0}
              trigger={null}
            >
              <Menu
                mode="vertical"
                selectedKeys={[selectedPath]}
                onClickMenuItem={handleMenuClick}
              >
                {groups.map((group) => (
                  <Menu.ItemGroup key={group.key} title={group.title}>
                    {group.items.map((item) => (
                      <Menu.Item key={item.path}>{t(item.titleKey)}</Menu.Item>
                    ))}
                  </Menu.ItemGroup>
                ))}
              </Menu>
            </Layout.Sider>

            {!collapsed && (
              <div
                className="admin-sider-backdrop"
                onClick={() => setCollapsed(true)}
                aria-hidden="true"
              />
            )}

            <Layout.Content className="admin-content" key={location.pathname}>
              <Outlet context={{ admin }} />
            </Layout.Content>
          </Layout>
        </Layout>
      </Refine>
    </ConfigProvider>
  )
}

export default AdminLayout
