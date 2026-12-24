import { versionFor, switchVersion } from './siteVersion';
import React, { useState, useEffect, useRef, Component, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { I18nContext, I18nProvider, useI18n } from './contexts/I18nContext';
import { SiteSettingsProvider, useSiteSettings } from './contexts/SiteSettingsContext';
import useTranslation from './hooks/useTranslation';
import { assetUrl } from './utils/apiBase';
import { stripEmbeddedSuffix, formatErrorMessage, copyText } from './utils/errorMeta';
import { getPendingLoginNext, clearPendingLoginNext } from './utils/loginNext';
import NavBar from './components/NavBar';
import Modal from './components/Modal';
import AdminErrorBoundary from './components/AdminErrorBoundary';
import ForceEmailChange from './components/ForceEmailChange';
import Force2FASetup from './components/Force2FASetup';
import Home from './components/Home';
import EpisodeDetail from './components/EpisodeDetail';
import Login from './components/Login';
import Register from './components/Register';
import NotFound from './components/NotFound';
import OfflineIndicator from './components/OfflineIndicator';
import InstallPrompt from './components/InstallPrompt';
import BrowserCompat from './components/BrowserCompat';
import AnnouncementBanner from './components/AnnouncementBanner';
import AnnouncementPopup from './components/AnnouncementPopup';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowsRotate, faGear, faPalette, faXmark } from '@fortawesome/free-solid-svg-icons';
import { SiGithub } from '@icons-pack/react-simple-icons';

const Profile = lazy(() => import('./components/Profile'));
const Admin = lazy(() => import('./components/Admin'));
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const AdminEpisodes = lazy(() => import('./components/AdminEpisodes'));
const AdminUsers = lazy(() => import('./components/AdminUsers'));
const AdminCategories = lazy(() => import('./components/AdminCategories'));
const AdminBanners = lazy(() => import('./components/AdminBanners'));
const AdminReview = lazy(() => import('./components/AdminReview'));
const AdminEpisodeTrash = lazy(() => import('./components/AdminEpisodeTrash'));
const AdminCreatorProfile = lazy(() => import('./components/AdminCreatorProfile'));
const AdminCreatorProfiles = lazy(() => import('./components/AdminCreatorProfiles'));
const AdminAnnouncements = lazy(() => import('./components/AdminAnnouncements'));
const AdminSiteContent = lazy(() => import('./components/AdminSiteContent'));
const AdminReports = lazy(() => import('./components/AdminReports'));
const AdminStats = lazy(() => import('./components/AdminStats'));
const CreatorPage = lazy(() => import('./components/CreatorPage'));
const UpdateCalendar = lazy(() => import('./components/UpdateCalendar'));
const PrivacyPage = lazy(() => import('./components/SitePage').then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./components/SitePage').then(m => ({ default: m.TermsPage })));
const AboutPage = lazy(() => import('./components/SitePage').then(m => ({ default: m.AboutPage })));
const LicensePage = lazy(() => import('./components/SitePage').then(m => ({ default: m.LicensePage })));
const ChangePassword = lazy(() => import('./components/ChangePassword'));
const ChangeEmail = lazy(() => import('./components/ChangeEmail'));
const AccountSecurity = lazy(() => import('./components/AccountSecurity'));
const TwoFactorPage = lazy(() => import('./components/TwoFactorPage'));
const DeleteAccount = lazy(() => import('./components/DeleteAccount'));
const SharedFolder = lazy(() => import('./components/SharedFolder'));
const Settings = lazy(() => import('./components/Settings'));
const ResetPassword = lazy(() => import('./components/ResetPassword'));
const VerifyEmail = lazy(() => import('./components/VerifyEmail'));
const VerifyEmailChange = lazy(() => import('./components/VerifyEmailChange'));
const QQCallback = lazy(() => import('./components/QQCallback'));
const AdminEmailSettings = lazy(() => import('./components/AdminEmailSettings'));
const AdminAuditLogs = lazy(() => import('./components/AdminAuditLogs'));
const AdminBackup = lazy(() => import('./components/AdminBackup'));
const AdminFeedback = lazy(() => import('./components/AdminFeedback'));
const AdminApiUsage = lazy(() => import('./components/AdminApiUsage'));
const AdminFriendLinks = lazy(() => import('./components/AdminFriendLinks'));
const AdminSessions = lazy(() => import('./components/AdminSessions'));
const UserDevices = lazy(() => import('./components/UserDevices'));
const FriendLinks = lazy(() => import('./components/FriendLinks'));
const FeedbackModal = lazy(() => import('./components/FeedbackModal'));
const ThemeColorPicker = lazy(() => import('./components/ThemeColorPicker'));
const AdminAnalytics = lazy(() => import('./components/AdminAnalytics'));
const AdminThemes = lazy(() => import('./components/AdminThemes'));
const AdminThemeReview = lazy(() => import('./components/AdminThemeReview'));
const Timeline = lazy(() => import('./components/Timeline'));

const getRoutePageTitleKey = (pathname) => {
  // 管理后台路由
  if (pathname === '/admin') return 'pageTitle.admin';
  if (pathname.startsWith('/admin/dashboard')) return 'pageTitle.adminDashboard';
  if (pathname.startsWith('/admin/episodes')) return 'pageTitle.adminEpisodes';
  if (pathname.startsWith('/admin/users')) return 'pageTitle.adminUsers';
  if (pathname.startsWith('/admin/categories')) return 'pageTitle.adminCategories';
  if (pathname.startsWith('/admin/banners')) return 'pageTitle.adminBanners';
  if (pathname.startsWith('/admin/review')) return 'pageTitle.adminReview';
  if (pathname.startsWith('/admin/episode-trash')) return 'pageTitle.adminEpisodeTrash';
  if (pathname.startsWith('/admin/theme-review')) return 'pageTitle.adminThemeReview';
  if (pathname.startsWith('/admin/reports')) return 'pageTitle.adminReports';
  if (pathname.startsWith('/admin/stats')) return 'pageTitle.adminStats';
  if (pathname.startsWith('/admin/creator-profiles')) return 'pageTitle.adminCreatorProfiles';
  if (pathname.startsWith('/admin/announcements')) return 'pageTitle.adminAnnouncements';
  if (pathname.startsWith('/admin/creator-profile')) return 'pageTitle.adminCreatorProfile';
  if (pathname.startsWith('/admin/site-content')) return 'pageTitle.adminSiteContent';
  if (pathname.startsWith('/admin/email-settings')) return 'pageTitle.adminEmailSettings';
  if (pathname.startsWith('/admin/audit-logs')) return 'pageTitle.adminAuditLogs';
  if (pathname.startsWith('/admin/backup')) return 'pageTitle.adminBackup';
  if (pathname.startsWith('/admin/feedback')) return 'pageTitle.adminFeedback';
  if (pathname.startsWith('/admin/api-usage')) return 'pageTitle.adminApiUsage';
  if (pathname.startsWith('/admin/friend-links')) return 'pageTitle.adminFriendLinks';
  if (pathname.startsWith('/admin/sessions')) return 'pageTitle.adminSessions';
  if (pathname.startsWith('/admin/analytics')) return 'pageTitle.adminAnalytics';
  if (pathname.startsWith('/admin/themes')) return 'pageTitle.adminThemes';

  // 公共路由
  if (pathname === '/') return 'pageTitle.home';
  if (pathname.startsWith('/episode/')) return 'pageTitle.episodeDetail';
  if (pathname === '/login') return 'pageTitle.login';
  if (pathname === '/register') return 'pageTitle.register';
  if (pathname === '/profile') return 'pageTitle.profile';
  if (pathname === '/devices') return 'pageTitle.devices';
  if (pathname === '/change-password') return 'pageTitle.changePassword';
  if (pathname === '/change-email') return 'pageTitle.changeEmail';
  if (pathname === '/account-security') return 'pageTitle.accountSecurity';
  if (pathname === '/two-factor') return 'pageTitle.twoFactor';
  if (pathname === '/delete-account') return 'pageTitle.deleteAccount';
  if (pathname === '/settings') return 'pageTitle.settings';
  if (pathname === '/reset-password') return 'pageTitle.resetPassword';
  if (pathname === '/verify-email') return 'pageTitle.verifyEmail';
  if (pathname === '/verify-email-change') return 'pageTitle.verifyEmailChange';
  if (pathname.startsWith('/shared-folder/')) return 'pageTitle.sharedFolder';
  if (pathname === '/calendar') return 'pageTitle.calendar';
  if (pathname === '/timeline') return 'pageTitle.timeline';
  if (pathname.startsWith('/creator/')) return 'pageTitle.creator';
  if (pathname === '/privacy') return 'pageTitle.privacy';
  if (pathname === '/terms') return 'pageTitle.terms';
  if (pathname === '/about') return 'pageTitle.about';
  if (pathname === '/friend-links') return 'pageTitle.friendLinks';
  if (pathname === '/license') return 'pageTitle.license';

  return null;
};

const LoadingFallback = () => {
  const { t } = useI18n();
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
      <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
        <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
        <div>{t('common.loading')}</div>
      </div>
    </div>
  );
};

// 后台路由权限：与后端 handler 的 Protect 角色保持一致
const ADMIN_ROLES_ALL = ['creator', 'admin', 'superadmin'];
const ADMIN_ROLES_UP = ['admin', 'superadmin'];
const ADMIN_ROLES_SUPER = ['superadmin'];

const AdminGuard = ({ children, roles }) => {
  const [verifying, setVerifying] = React.useState(true);
  // checking | ok | denied(角色不足) | guest(未登录/无后台权限)
  const [state, setState] = React.useState('checking');
  const location = useLocation();
  // 用字符串做依赖，避免调用方传入的数组字面量导致 effect 反复触发
  const rolesKey = Array.isArray(roles) ? roles.join(',') : '';

  React.useEffect(() => {
    let cancelled = false;
    const verifyAdmin = async () => {
      try {
        const res = await axios.get('/api/admin/verify', { skipRedirect: true });
        const role = res.data?.admin?.role || res.data?.role || 'user';
        if (cancelled) return;
        const allowed = rolesKey ? rolesKey.split(',') : null;
        setState(allowed && !allowed.includes(role) ? 'denied' : 'ok');
      } catch {
        if (!cancelled) setState('guest');
      }
      if (!cancelled) setVerifying(false);
    };
    verifyAdmin();
    return () => { cancelled = true; };
  }, [location.pathname, rolesKey]);

  if (verifying) return <LoadingFallback />;
  if (state === 'guest') return <Navigate to="/login" replace />;
  if (state === 'denied') return <Navigate to="/admin/dashboard" replace />;
  return children;
};

// 后端提交号：同一页面生命周期内只需取一次（页脚重挂载不重复请求）。
// 探测失败保留 unknown 且不重试：后端不可用时页脚应显示 b:unknown，而不是反复打接口。
let backendCommitPromise = null;
const fetchBackendCommit = () => {
  if (!backendCommitPromise) {
    backendCommitPromise = axios.get('/api/version', { skipRedirect: true })
      .then(res => res.data?.commit || 'unknown')
      .catch(() => 'unknown');
  }
  return backendCommitPromise;
};

const FooterBeian = () => {
  const { t } = useI18n();
  const { getLocalizedContent } = useTranslation();
  const [aboutData, setAboutData] = useState(null);
  const [showGithubModal, setShowGithubModal] = useState(false);
  const [hasCustomBg, setHasCustomBg] = useState(false);
  const [backendCommit, setBackendCommit] = useState('…');

  useEffect(() => {
    let cancelled = false;
    fetchBackendCommit().then(commit => { if (!cancelled) setBackendCommit(commit); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    axios.get('/api/site-content/about')
      .then(res => {
        try {
          const data = JSON.parse(res.data.content);
          setAboutData(data);
        } catch (e) {}
      })
      .catch(() => {});
  }, []);

  // 监听自定义背景启用状态：只在自定义背景启用且显示时才显示毛玻璃
  useEffect(() => {
    const checkBg = () => {
      setHasCustomBg(document.documentElement.getAttribute('data-custom-bg') === 'true');
    };
    checkBg();
    const observer = new MutationObserver(checkBg);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-custom-bg'] });
    return () => observer.disconnect();
  }, []);

  // 版本标签恒有值（构建期注入 __APP_COMMIT__），不再用"关于内容是否为空"决定是否渲染页脚。
  if (!aboutData) return null;

  const copyright = getLocalizedContent(aboutData, 'copyright') || aboutData.copyright || '';
  const aiDisclaimer = getLocalizedContent(aboutData, 'aiDisclaimer') || aboutData.aiDisclaimer || '';

  return (
    <div className="site-footer-meta" style={{
      position: 'fixed', bottom: '12px', right: '16px', zIndex: 50,
      display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px',
      opacity: 0.5, transition: 'opacity 0.3s',
      fontSize: '12px', lineHeight: 1.6,
      padding: '6px 10px', borderRadius: '8px',
      // 仅在自定义背景启用且显示时才使用毛玻璃背景，确保右下角信息可读
      background: hasCustomBg ? 'rgba(var(--background-rgb), 0.6)' : 'transparent',
      backdropFilter: hasCustomBg ? 'blur(8px)' : 'none',
      WebkitBackdropFilter: hasCustomBg ? 'blur(8px)' : 'none',
    }}
    onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
    onMouseLeave={(e) => e.currentTarget.style.opacity = '0.5'}
    >
      <button
        onClick={() => window.location.reload()}
        title={t('common.refreshPage')}
        style={{
          background: 'var(--card)', border: '1px solid var(--border)',
          borderRadius: '8px', padding: '4px 8px', cursor: 'pointer',
          color: 'var(--text-secondary)', fontSize: '12px',
          display: 'flex', alignItems: 'center', gap: '4px',
          transition: 'all 0.2s', marginBottom: '4px'
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
      >
        <FontAwesomeIcon icon={faArrowsRotate} style={{ fontSize: 12 }} aria-hidden="true" />
        {t('common.refresh')}
      </button>
      {copyright && (
        <span style={{ color: 'var(--text-secondary)' }}>{copyright}</span>
      )}
      {aiDisclaimer && (
        <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>{aiDisclaimer}</span>
      )}
      {aboutData.icp && (
        <a
          href={`https://beian.miit.gov.cn/#/Integrated/index`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}
          onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
          onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
        >{aboutData.icp}</a>
      )}
      {aboutData.policeRecord && (
        <a
          href={`https://beian.mps.gov.cn/#/query/webSearch`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--text-secondary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
          onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
          onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
        >
          <img src="https://www.beian.gov.cn/img/ghs.png"
            alt="" style={{ width: '14px', height: '14px' }} />
          {aboutData.policeRecord}
        </a>
      )}
      <Link to="/license" style={{ color: 'var(--text-tertiary)', textDecoration: 'none' }}
        onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
        onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
      >{t('footer.licenseAgreement')}</Link>
      <span
        onClick={() => setShowGithubModal(true)}
        style={{ color: 'var(--text-tertiary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
        onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
        onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
      >
        <SiGithub size={14} color="currentColor" title="GitHub" style={{ flexShrink: 0 }} />
        {t('footer.githubProject')}
      </span>
      <Modal
        isOpen={showGithubModal}
        onClose={() => setShowGithubModal(false)}
        maxWidth="460px"
        contentStyle={{ width: 'min(360px, calc(100vw - 40px))' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--foreground)' }}>{t('footer.githubProject')}</h3>
          <button onClick={() => setShowGithubModal(false)} aria-label={t('common.close')} style={{
            background: 'none', border: 'none', color: 'var(--text-secondary)',
            fontSize: '20px', cursor: 'pointer', padding: '4px 8px', lineHeight: 1
          }}><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{
            padding: '14px 16px',
            borderRadius: '12px', background: 'var(--hover-bg)', border: '1px solid var(--border)',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <FontAwesomeIcon icon={faPalette} style={{ fontSize: 18 }} aria-hidden="true" />
              <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--foreground)' }}>{t('footer.frontendProject')}</div>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'var(--card)', padding: '1px 8px', borderRadius: '4px', border: '1px solid var(--border)' }}>GPL v3.0</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px', opacity: 0.85 }}>Furry-Drama-Tracker/frontend</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link to="/license" onClick={() => setShowGithubModal(false)} style={{ fontSize: '12px', color: 'var(--primary)', textDecoration: 'none' }}
                onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
              >{t('footer.viewLicense')}</Link>
              <a href="https://github.com/Furry-Drama-Tracker/frontend" target="_blank" rel="noopener noreferrer" onClick={() => setShowGithubModal(false)} style={{
                padding: '6px 12px', borderRadius: '8px', background: 'var(--primary)',
                color: '#fff', textDecoration: 'none', fontSize: '12px', fontWeight: 600,
                flexShrink: 0, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '5px',
                transition: 'transform 0.2s, box-shadow 0.2s, filter 0.2s'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 12px var(--shadow-modal)'; e.currentTarget.style.filter = 'brightness(1.05)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.filter = 'brightness(1)'; }}>
                <SiGithub size={12} color="currentColor" title="GitHub" />
                GitHub
              </a>
            </div>
          </div>
          <div style={{
            padding: '14px 16px',
            borderRadius: '12px', background: 'var(--hover-bg)', border: '1px solid var(--border)',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <FontAwesomeIcon icon={faGear} style={{ fontSize: 18 }} aria-hidden="true" />
              <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--foreground)' }}>{t('footer.backendProject')}</div>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'var(--card)', padding: '1px 8px', borderRadius: '4px', border: '1px solid var(--border)' }}>AGPL v3.0</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px', opacity: 0.85 }}>Furry-Drama-Tracker/backend</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link to="/license" onClick={() => setShowGithubModal(false)} style={{ fontSize: '12px', color: 'var(--primary)', textDecoration: 'none' }}
                onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
              >{t('footer.viewLicense')}</Link>
              <a href="https://github.com/Furry-Drama-Tracker/backend" target="_blank" rel="noopener noreferrer" onClick={() => setShowGithubModal(false)} style={{
                padding: '6px 12px', borderRadius: '8px', background: 'var(--primary)',
                color: '#fff', textDecoration: 'none', fontSize: '12px', fontWeight: 600,
                flexShrink: 0, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '5px',
                transition: 'transform 0.2s, box-shadow 0.2s, filter 0.2s'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 12px var(--shadow-modal)'; e.currentTarget.style.filter = 'brightness(1.05)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.filter = 'brightness(1)'; }}>
                <SiGithub size={12} color="currentColor" title="GitHub" />
                GitHub
              </a>
            </div>
          </div>
        </div>
      </Modal>
      <span
        style={{ color: 'var(--text-tertiary)' }}
        title={`v${__APP_VERSION__} · f:${__APP_COMMIT__} b:${backendCommit}`}
      >
        {`f:${__APP_COMMIT__} b:${backendCommit}`}
      </span>
    </div>
  );
};

function AppContent() {
  const { user, login, logout, initializing, updateUser } = useAuth();
  const { t, lang } = useI18n();
  const { settings: siteSettingsData } = useSiteSettings();
  const [showFeedback, setShowFeedback] = useState(false);
  const [apiError, setApiError] = useState(null); // {text, copyable}：text=统一格式错误串「码: 文案 (参考号)」
  const [copiedId, setCopiedId] = useState(false);
  const apiErrorTimer = useRef(null);
  const location = useLocation();

  // Finish the forced-2FA / forced-email-change flows on the public app, then
  // return to admin-ng when the login page was opened with a safe `next` path.
  const handleForceUpdate = (updates) => {
    const next = getPendingLoginNext();
    const merged = {
      ...(user || {}),
      ...(typeof updates === 'function' ? updates(user || {}) : updates),
    };
    updateUser(updates);
    if (next && !merged.forceEmailChange && !merged.force2FASetup) {
      clearPendingLoginNext();
      window.location.assign(next);
    }
  };

  const isAdminRoute = location.pathname.startsWith('/admin');
  const version = document.documentElement.dataset.siteVersion;
  // Read the public preference once per document. A switch in another tab
  // must not reload this tab and discard a form in progress.
  const [publicVersion] = useState(() => isAdminRoute ? versionFor('/') : version);
  const needsReload = version !== (isAdminRoute ? 'classic' : publicVersion);
  useEffect(() => {
    if (needsReload) window.location.reload();
  }, [needsReload]);

  useEffect(() => {
    const handleApiError = (e) => {
      const d = e.detail || {};
      let msg = typeof d.message === 'string' ? stripEmbeddedSuffix(d.message) : '';
      if (!msg) msg = d.messageKey ? t(d.messageKey) : '';
      if (apiErrorTimer.current) clearTimeout(apiErrorTimer.current);
      const text = formatErrorMessage(d.error, d.ref, msg);
      setApiError({ text, copyable: text !== msg });
      apiErrorTimer.current = setTimeout(() => setApiError(null), 10000);
    };
    window.addEventListener('api-error', handleApiError);
    return () => {
      window.removeEventListener('api-error', handleApiError);
      if (apiErrorTimer.current) clearTimeout(apiErrorTimer.current);
    };
  }, [t]);

  useEffect(() => {
    if (!siteSettingsData) return;
    const suffix = lang.charAt(0).toUpperCase() + lang.slice(1);
    const siteName = siteSettingsData[`browserTitle${suffix}`] || siteSettingsData.browserTitle || t('site.defaultName');
    const pageKey = getRoutePageTitleKey(location.pathname);
    const pageTitle = pageKey ? t(pageKey) : null;
    document.title = pageTitle ? `${pageTitle} - ${siteName}` : siteName;
    if (siteSettingsData.favicon) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = assetUrl(siteSettingsData.favicon);
    }
  }, [siteSettingsData, lang, location.pathname, t]);

  // ===== 站点背景壁纸：由主题功能提供（背景设置功能已并入主题） =====
  // 优先级：用户所选主题的壁纸（应用主题时写入 backgroundPrefs）> 站点默认主题壁纸（/api/themes/active）
  const [defaultThemeWallpaper, setDefaultThemeWallpaper] = useState(null);

  useEffect(() => {
    // 站点默认主题壁纸（未设置个人主题时全站兜底，含未登录访客）
    let cancelled = false;
    axios.get('/api/themes/active')
      .then(res => {
        if (!cancelled) setDefaultThemeWallpaper(res.data?.theme?.wallpaperUrl || null);
      })
      .catch(() => {
        if (!cancelled) setDefaultThemeWallpaper(null);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const userBg = user?.backgroundPrefs;
    // 背景开关语义：
    //   - 用户选了壁纸且 enabled=true → 显示用户壁纸（含自调透明度/模糊）；
    //   - 用户选了壁纸但 enabled=false → 用户主动关闭背景，不回落站点默认（图标不受影响）；
    //   - 壁纸槽为空（重置/清槽）或未登录 → 回落站点默认主题壁纸。
    let bg = null;
    if (userBg) {
      if (userBg.image && userBg.enabled) {
        bg = userBg;
      } else if (!userBg.image && defaultThemeWallpaper) {
        bg = { image: defaultThemeWallpaper };
      }
    } else if (defaultThemeWallpaper) {
      bg = { image: defaultThemeWallpaper };
    }

    if (bg) {
      root.style.setProperty('--bg-image', `url(${assetUrl(bg.image)})`);
      root.style.setProperty('--bg-opacity', ((bg.opacity !== undefined ? bg.opacity : 30) / 100).toString());
      root.style.setProperty('--bg-blur', `${bg.blur || 0}px`);
      root.setAttribute('data-custom-bg', 'true');
    } else {
      root.style.removeProperty('--bg-image');
      root.style.removeProperty('--bg-opacity');
      root.style.removeProperty('--bg-blur');
      root.removeAttribute('data-custom-bg');
    }
  }, [user, defaultThemeWallpaper]);

  // ===== PWA 运行时更新：主题色与图标等 meta =====
  // manifest 保持使用构建期生成的同源 manifest（vite-plugin-pwa）：
  // 后端动态 manifest 在跨域部署下会以 API 域名为基准解析 start_url/scope/icons，
  // 导致安装后的应用指向 API 域名，因此不再改指向 /api/site-content/pwa-manifest。
  useEffect(() => {
    if (!siteSettingsData) return;
    const pwaName = siteSettingsData.pwaName || siteSettingsData.siteName || t('site.defaultName');
    const pwaShortName = siteSettingsData.pwaShortName || (pwaName || '').slice(0, 12);
    const pwaThemeColor = siteSettingsData.pwaThemeColor || '#6366f1';

    // 更新 apple-touch-icon
    if (siteSettingsData.pwaIcon512 || siteSettingsData.pwaIcon192) {
      let appleLink = document.querySelector("link[rel='apple-touch-icon']");
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        document.head.appendChild(appleLink);
      }
      appleLink.href = assetUrl(siteSettingsData.pwaIcon512 || siteSettingsData.pwaIcon192);
    }

    // 更新 apple-mobile-web-app-title
    const setMeta = (name, content) => {
      if (!content) return;
      let meta = document.querySelector(`meta[name='${name}']`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };
    setMeta('apple-mobile-web-app-title', pwaShortName || pwaName);
    setMeta('application-name', pwaShortName || pwaName);
    setMeta('theme-color', pwaThemeColor);
    setMeta('msapplication-TileColor', pwaThemeColor);
  }, [siteSettingsData, t]);

  if (initializing || needsReload) {
    return (
      <div className="container" style={{textAlign: 'center', paddingTop: '100px'}}>
        <h2>{t('common.loading')}</h2>
      </div>
    );
  }

  if (isAdminRoute) {
    return (
      <>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<AdminGuard roles={ADMIN_ROLES_ALL}><AdminDashboard /></AdminGuard>} />
              <Route path="episodes" element={<AdminGuard roles={ADMIN_ROLES_ALL}><AdminEpisodes /></AdminGuard>} />
              <Route path="users" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminUsers /></AdminGuard>} />
              <Route path="categories" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminCategories /></AdminGuard>} />
              <Route path="banners" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminBanners /></AdminGuard>} />
              <Route path="review" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminReview /></AdminGuard>} />
              <Route path="episode-trash" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminEpisodeTrash /></AdminGuard>} />
              <Route path="reports" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminReports /></AdminGuard>} />
              <Route path="stats" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminStats /></AdminGuard>} />
              <Route path="creator-profile" element={<AdminGuard roles={ADMIN_ROLES_ALL}><AdminCreatorProfile /></AdminGuard>} />
              <Route path="creator-profiles" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminCreatorProfiles /></AdminGuard>} />
              <Route path="announcements" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminAnnouncements /></AdminGuard>} />
              <Route path="site-content" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminSiteContent /></AdminGuard>} />
              <Route path="email-settings" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminEmailSettings /></AdminGuard>} />
              <Route path="audit-logs" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminAuditLogs /></AdminGuard>} />
              <Route path="backup" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminBackup /></AdminGuard>} />
              <Route path="feedback" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminFeedback /></AdminGuard>} />
              <Route path="api-usage" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminApiUsage /></AdminGuard>} />
              <Route path="friend-links" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminFriendLinks /></AdminGuard>} />
              <Route path="sessions" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminSessions /></AdminGuard>} />
              <Route path="analytics" element={<AdminGuard roles={ADMIN_ROLES_UP}><AdminAnalytics /></AdminGuard>} />
              <Route path="themes" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminThemes /></AdminGuard>} />
              <Route path="theme-review" element={<AdminGuard roles={ADMIN_ROLES_SUPER}><AdminThemeReview /></AdminGuard>} />
            </Route>
          </Routes>
        </Suspense>
      </>
    );
  }

  return (
    <>
      <a href="#main-content" className="skip-link">{t('common.skipToMain')}</a>
      <AnnouncementBanner />
      <NavBarErrorBoundary>
        <NavBar onFeedback={() => setShowFeedback(true)} />
      </NavBarErrorBoundary>
      <div className="container" id="main-content">
        <div className="site-version" role="group" aria-label={t('siteVersion.label')}>
          {['classic', 'modern'].map(name => (
            <button key={name} type="button" aria-pressed={version === name}
              onClick={() => switchVersion(name)}>{t('siteVersion.' + name)}</button>
          ))}
        </div>
        <div key={location.pathname} className="page-enter">
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/episode/:id" element={<EpisodeDetail user={user} />} />
            <Route path="/login" element={<Login login={login} />} />
            <Route path="/register" element={<Register />} />
            <Route path="/profile" element={user ? <Profile user={user} setUser={updateUser} logout={logout} /> : <Navigate to="/login" />} />
            <Route path="/devices" element={user ? <UserDevices user={user} /> : <Navigate to="/login" />} />
            <Route path="/change-password" element={user ? <ChangePassword user={user} /> : <Navigate to="/login" />} />
            <Route path="/change-email" element={user ? <ChangeEmail user={user} /> : <Navigate to="/login" />} />
            <Route path="/account-security" element={user ? <AccountSecurity user={user} /> : <Navigate to="/login" />} />
            <Route path="/two-factor" element={user ? <TwoFactorPage user={user} setUser={updateUser} /> : <Navigate to="/login" />} />
            <Route path="/delete-account" element={user ? <DeleteAccount user={user} /> : <Navigate to="/login" />} />
            <Route path="/settings" element={user ? <Settings user={user} /> : <Navigate to="/login" />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/verify-email-change" element={<VerifyEmailChange />} />
            {/* QQ 互联授权回调：redirect_uri 需指向本页（?code=xxx&state=yyy） */}
            <Route path="/auth/qq/callback" element={<QQCallback />} />
            <Route path="/shared-folder/:shareToken" element={<SharedFolder />} />
            <Route path="/calendar" element={<UpdateCalendar />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/creator/:id" element={<CreatorPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/friend-links" element={<FriendLinks />} />
            <Route path="/license" element={<LicensePage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        </div>
      </div>
      <FooterBeian />
      <FeedbackModal show={showFeedback} onClose={() => setShowFeedback(false)} user={user} />
      <ThemeColorPicker />
      <OfflineIndicator />
      <InstallPrompt />
      <AnnouncementPopup />
      {user?.forceEmailChange && (
        <ForceEmailChange onUpdate={handleForceUpdate} onLogout={logout} />
      )}
      {user?.force2FASetup && !user?.forceEmailChange && (
        <Force2FASetup onUpdate={handleForceUpdate} onLogout={logout} />
      )}
      {apiError && (
        <div style={{
          position: 'fixed', top: '20px', right: '20px', background: '#e74c3c', color: '#fff',
          padding: '12px 16px', borderRadius: '8px', zIndex: 10000, fontSize: '14px',
          maxWidth: '360px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <span style={{ flex: 1, whiteSpace: 'pre-line' }}>{apiError.text}</span>
            <button
              onClick={() => setApiError(null)}
              aria-label={t('common.close')}
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '15px', padding: '0 2px', lineHeight: 1 }}
            >
              <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
            </button>
          </div>
          {apiError.copyable && (
            <div style={{ marginTop: '6px', display: 'flex', justifyContent: 'flex-end', fontSize: '12px', opacity: 0.85 }}>
              <button
                onClick={async () => {
                  if (await copyText(apiError.text)) {
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 2000);
                  }
                }}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '12px', padding: 0, textDecoration: 'underline' }}
              >
                {copiedId ? t('common.copied') : t('common.copy')}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function App() {
  return (
    <Router>
      <ThemeProvider>
        <I18nProvider>
          <SiteSettingsProvider>
            <AuthProvider>
              <ErrorBoundary>
                <BrowserCompat>
                  <AppContent />
                </BrowserCompat>
              </ErrorBoundary>
            </AuthProvider>
          </SiteSettingsProvider>
        </I18nProvider>
      </ThemeProvider>
    </Router>
  );
}

class NavBarErrorBoundary extends Component {
  static contextType = I18nContext;
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      const t = this.context?.t || ((k) => k);
      return (
        <header style={{ padding: '12px 20px', background: 'var(--card)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/" style={{ fontWeight: 700, fontSize: '18px', color: 'var(--primary)', textDecoration: 'none' }}>{t('admin.brand')}</Link>
          <button onClick={() => window.location.reload()} style={{ marginLeft: 'auto', padding: '6px 14px', borderRadius: '6px', background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '13px' }}>{t('common.refresh')}</button>
        </header>
      );
    }
    return this.props.children;
  }
}

class ErrorBoundary extends Component {
  static contextType = I18nContext;
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidMount() {
  }
  componentWillUnmount() {
  }
  render() {
    if (this.state.hasError) {
      const { t } = this.context || {};
      return (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--foreground)' }}>
          <h2>{t('common.pageLoadError')}</h2>
          <p style={{ color: 'var(--destructive-text)', margin: '16px 0' }}>{import.meta.env.PROD ? t('common.pageLoadError') : this.state.error?.message}</p>
          <button onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }} style={{ padding: '10px 24px', borderRadius: '8px', background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '14px' }}>{t('common.refreshPage')}</button>
        </div>
      );
    }
    return this.props.children;
  }
}

// 全局异步错误处理
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

export default App;
