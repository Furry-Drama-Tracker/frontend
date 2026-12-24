// Single source of truth for admin-ng navigation, routes, and page-level roles.
// The backend remains the final authority; this manifest only drives the UI.

export type AdminRole = 'creator' | 'admin' | 'superadmin';

export const ALL_ROLES: AdminRole[] = ['creator', 'admin', 'superadmin'];
export const ADMIN_UP_ROLES: AdminRole[] = ['admin', 'superadmin'];
export const SUPER_ONLY_ROLES: AdminRole[] = ['superadmin'];

export interface AdminPage {
  /** Stable id used to find the lazy page component. */
  id: string;
  /** Full path under the /admin-ng mount. */
  path: string;
  /** i18n menu/page title key. */
  titleKey: string;
  roles: AdminRole[];
  component: string;
}

export interface AdminNavGroup {
  key: string;
  zh: string;
  en: string;
  items: AdminPage[];
}

export const ADMIN_BASE_PATH = '/admin-ng';

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    key: 'overview',
    zh: '概览',
    en: 'Overview',
    items: [
      {
        id: 'dashboard',
        path: '/admin-ng/dashboard',
        titleKey: 'pageTitle.adminDashboard',
        roles: ALL_ROLES,
        component: 'AdminDashboard',
      },
    ],
  },
  {
    key: 'content',
    zh: '内容管理',
    en: 'Content',
    items: [
      {
        id: 'episodes',
        path: '/admin-ng/episodes',
        titleKey: 'pageTitle.adminEpisodes',
        roles: ALL_ROLES,
        component: 'AdminEpisodes',
      },
      {
        id: 'episode-trash',
        path: '/admin-ng/episode-trash',
        titleKey: 'pageTitle.adminEpisodeTrash',
        roles: ADMIN_UP_ROLES,
        component: 'AdminEpisodeTrash',
      },
      {
        id: 'categories',
        path: '/admin-ng/categories',
        titleKey: 'pageTitle.adminCategories',
        roles: ADMIN_UP_ROLES,
        component: 'AdminCategories',
      },
      {
        id: 'banners',
        path: '/admin-ng/banners',
        titleKey: 'pageTitle.adminBanners',
        roles: ADMIN_UP_ROLES,
        component: 'AdminBanners',
      },
      {
        id: 'announcements',
        path: '/admin-ng/announcements',
        titleKey: 'pageTitle.adminAnnouncements',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminAnnouncements',
      },
      {
        id: 'site-content',
        path: '/admin-ng/site-content',
        titleKey: 'pageTitle.adminSiteContent',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminSiteContent',
      },
      {
        id: 'friend-links',
        path: '/admin-ng/friend-links',
        titleKey: 'pageTitle.adminFriendLinks',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminFriendLinks',
      },
    ],
  },
  {
    key: 'moderation',
    zh: '审核与治理',
    en: 'Moderation',
    items: [
      {
        id: 'review',
        path: '/admin-ng/review',
        titleKey: 'pageTitle.adminReview',
        roles: ADMIN_UP_ROLES,
        component: 'AdminReview',
      },
      {
        id: 'reports',
        path: '/admin-ng/reports',
        titleKey: 'pageTitle.adminReports',
        roles: ADMIN_UP_ROLES,
        component: 'AdminReports',
      },
      {
        id: 'feedback',
        path: '/admin-ng/feedback',
        titleKey: 'pageTitle.adminFeedback',
        roles: ADMIN_UP_ROLES,
        component: 'AdminFeedback',
      },
    ],
  },
  {
    key: 'users',
    zh: '用户管理',
    en: 'Users',
    items: [
      {
        id: 'users',
        path: '/admin-ng/users',
        titleKey: 'pageTitle.adminUsers',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminUsers',
      },
      {
        id: 'creator-profiles',
        path: '/admin-ng/creator-profiles',
        titleKey: 'pageTitle.adminCreatorProfiles',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminCreatorProfiles',
      },
      {
        id: 'creator-profile',
        path: '/admin-ng/creator-profile',
        titleKey: 'pageTitle.adminCreatorProfile',
        roles: ALL_ROLES,
        component: 'AdminCreatorProfile',
      },
      {
        id: 'sessions',
        path: '/admin-ng/sessions',
        titleKey: 'pageTitle.adminSessions',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminSessions',
      },
    ],
  },
  {
    key: 'themes',
    zh: '主题外观',
    en: 'Themes',
    items: [
      {
        id: 'themes',
        path: '/admin-ng/themes',
        titleKey: 'pageTitle.adminThemes',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminThemes',
      },
      {
        id: 'theme-review',
        path: '/admin-ng/theme-review',
        titleKey: 'pageTitle.adminThemeReview',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminThemeReview',
      },
    ],
  },
  {
    key: 'system',
    zh: '数据与系统',
    en: 'Data & System',
    items: [
      {
        id: 'analytics',
        path: '/admin-ng/analytics',
        titleKey: 'pageTitle.adminAnalytics',
        roles: ADMIN_UP_ROLES,
        component: 'AdminAnalytics',
      },
      {
        id: 'stats',
        path: '/admin-ng/stats',
        titleKey: 'pageTitle.adminStats',
        roles: ADMIN_UP_ROLES,
        component: 'AdminStats',
      },
      {
        id: 'api-usage',
        path: '/admin-ng/api-usage',
        titleKey: 'pageTitle.adminApiUsage',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminApiUsage',
      },
      {
        id: 'audit-logs',
        path: '/admin-ng/audit-logs',
        titleKey: 'pageTitle.adminAuditLogs',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminAuditLogs',
      },
      {
        id: 'email-settings',
        path: '/admin-ng/email-settings',
        titleKey: 'pageTitle.adminEmailSettings',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminEmailSettings',
      },
      {
        id: 'backup',
        path: '/admin-ng/backup',
        titleKey: 'pageTitle.adminBackup',
        roles: SUPER_ONLY_ROLES,
        component: 'AdminBackup',
      },
    ],
  },
];

export const ADMIN_PAGES: AdminPage[] = ADMIN_NAV_GROUPS.flatMap((group) => group.items);

/** Every URL that needs a static index.html shell for deep-link refreshes. */
export const ADMIN_ROUTE_PATHS: string[] = [ADMIN_BASE_PATH, ...ADMIN_PAGES.map((page) => page.path)];

export function findAdminPage(pathname: string): AdminPage | undefined {
  return ADMIN_PAGES.find(
    (page) => pathname === page.path || pathname.startsWith(`${page.path}/`),
  );
}

export function canAccessPage(page: AdminPage, role: string | undefined): boolean {
  return !!role && page.roles.includes(role as AdminRole);
}
