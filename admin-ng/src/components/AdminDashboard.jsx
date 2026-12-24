import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBullhorn, faChartLine, faClipboardList, faCommentDots, faDatabase, faEnvelope, faFile, faFilm, faGear, faImage, faLink, faListCheck, faMobileScreen, faPalette, faRotate, faTag, faTrash, faTriangleExclamation, faUser, faUsers } from '@fortawesome/free-solid-svg-icons';
import { Card, Button, Tag, Alert, Space } from '@arco-design/web-react';
import { formatApiError } from '../utils/errorMeta';
import { usePendingCountsQuery } from '../features/dashboard/queries';
import { useAutoCompleteEpisodes, useCheckPremieres } from '../features/dashboard/mutations';

const EMPTY_PENDING_COUNTS = { episodes: 0, reports: 0, feedbacks: 0, friendLinks: 0, themes: 0 };

const ICONS = {
  episode: faFilm,
  user: faUser,
  tag: faTag,
  image: faImage,
  users: faUsers,
  palette: faPalette,
  megaphone: faBullhorn,
  file: faFile,
  mail: faEnvelope,
  clipboard: faClipboardList,
  database: faDatabase,
  link: faLink,
  device: faMobileScreen,
  chart: faChartLine,
  check: faListCheck,
  trash: faTrash,
  alert: faTriangleExclamation,
  feedback: faCommentDots,
};

const AdminIcon = ({ name, size = 18 }) => (
  <FontAwesomeIcon icon={ICONS[name] || ICONS.file} style={{ fontSize: size }} aria-hidden="true" />
);

const AdminDashboard = () => {
  const { admin } = useOutletContext();
  const { t } = useI18n();
  const [statusMsg, setStatusMsg] = useState('');
  const [statusError, setStatusError] = useState(false);
  const statusTimerRef = useRef(null);
  const { data: pendingCountsData } = usePendingCountsQuery(!!admin);
  const pendingCounts = pendingCountsData || EMPTY_PENDING_COUNTS;
  const autoCompleteMutation = useAutoCompleteEpisodes();
  const checkPremieresMutation = useCheckPremieres();

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  const clearStatusMsg = useCallback(() => {
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => setStatusMsg(''), 3000);
  }, []);

  if (!admin) return null;

  const roleText = admin.role === 'superadmin'
    ? t('adminDashboard.roleSuperadmin')
    : admin.role === 'admin'
      ? t('adminDashboard.roleAdmin')
      : t('adminDashboard.roleCreator');

  const isSuper = admin.role === 'superadmin';
  const isAdmin = admin.role === 'admin' || isSuper;
  const isCreator = admin.role === 'creator';

  const cards = [
    {
      to: '/admin-ng/episodes',
      icon: 'episode',
      title: t('adminDashboard.episodeManagement'),
      desc: isCreator ? t('adminDashboard.episodeManagementDescCreator') : t('adminDashboard.episodeManagementDesc'),
      badge: pendingCounts.episodes,
      show: true,
    },
    {
      to: '/admin-ng/creator-profile',
      icon: 'user',
      title: t('adminDashboard.creatorProfile'),
      desc: t('adminDashboard.creatorProfileDesc'),
      show: isCreator,
    },
    {
      to: '/admin-ng/categories',
      icon: 'tag',
      title: t('adminDashboard.categoryManagement'),
      desc: t('adminDashboard.categoryManagementDesc'),
      show: !isCreator,
    },
    {
      to: '/admin-ng/banners',
      icon: 'image',
      title: t('adminDashboard.bannerManagement'),
      desc: t('adminDashboard.bannerManagementDesc'),
      show: !isCreator,
    },
    {
      to: '/admin-ng/users',
      icon: 'users',
      title: t('adminDashboard.userManagement'),
      desc: t('adminDashboard.userManagementDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/creator-profiles',
      icon: 'palette',
      title: t('adminDashboard.creatorProfilesManagement'),
      desc: t('adminDashboard.creatorProfilesManagementDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/announcements',
      icon: 'megaphone',
      title: t('adminDashboard.announcementManagement'),
      desc: t('adminDashboard.announcementManagementDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/site-content',
      icon: 'file',
      title: t('adminDashboard.siteContentManagement'),
      desc: t('adminDashboard.siteContentManagementDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/email-settings',
      icon: 'mail',
      title: t('adminDashboard.emailSettings'),
      desc: t('adminDashboard.emailSettingsDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/audit-logs',
      icon: 'clipboard',
      title: t('adminDashboard.auditLogs'),
      desc: t('adminDashboard.auditLogsDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/backup',
      icon: 'database',
      title: t('adminDashboard.backup'),
      desc: t('adminDashboard.backupDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/friend-links',
      icon: 'link',
      title: t('adminDashboard.friendLinks'),
      desc: t('adminDashboard.friendLinksDesc'),
      badge: pendingCounts.friendLinks,
      show: isSuper,
    },
    {
      to: '/admin-ng/sessions',
      icon: 'device',
      title: t('adminDashboard.deviceManagement'),
      desc: t('adminDashboard.deviceManagementDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/api-usage',
      icon: 'chart',
      title: t('adminDashboard.apiUsage'),
      desc: t('adminDashboard.apiUsageDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/analytics',
      icon: 'chart',
      title: t('adminDashboard.analytics'),
      desc: t('adminDashboard.analyticsDesc'),
      show: isAdmin,
    },
    {
      to: '/admin-ng/themes',
      icon: 'palette',
      title: t('adminDashboard.themes'),
      desc: t('adminDashboard.themesDesc'),
      show: isSuper,
    },
    {
      to: '/admin-ng/theme-review',
      icon: 'palette',
      title: t('adminDashboard.themeReview'),
      desc: t('adminDashboard.themeReviewDesc'),
      badge: pendingCounts.themes,
      show: isSuper,
    },
    {
      to: '/admin-ng/feedback',
      icon: 'feedback',
      title: t('adminDashboard.feedback'),
      desc: t('adminDashboard.feedbackDesc'),
      badge: pendingCounts.feedbacks,
      show: isAdmin,
    },
    {
      to: '/admin-ng/review',
      icon: 'check',
      title: t('adminDashboard.reviewManagement'),
      desc: t('adminDashboard.reviewManagementDesc'),
      badge: pendingCounts.episodes,
      // 后端 /admin-ng/review 仅 admin/superadmin 可访问（AdminLayout 侧栏同步过滤）
      show: isAdmin,
    },
    {
      to: '/admin-ng/episode-trash',
      icon: 'trash',
      title: t('adminDashboard.episodeTrash'),
      desc: t('adminDashboard.episodeTrashDesc'),
      // /admin-ng/episode-trash 同为 ADMIN_UP 路由，创作者不展示该入口
      show: isAdmin,
    },
    {
      to: '/admin-ng/reports',
      icon: 'alert',
      title: t('adminDashboard.reportManagement'),
      desc: t('adminDashboard.reportManagementDesc'),
      badge: pendingCounts.reports,
      show: isAdmin,
    },
  ].filter((c) => c.show);

  const runAutoStatus = async (mutation) => {
    try {
      const res = await mutation.mutateAsync();
      setStatusError(false);
      setStatusMsg(res.message);
    } catch (e) {
      setStatusError(true);
      setStatusMsg(formatApiError(e, t('adminDashboard.operationFailed')));
    }
    clearStatusMsg();
  };

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">{t('adminDashboard.welcome', { name: admin.username })}</h1>
          <p className="admin-page-desc">
            {t('adminDashboard.roleLabel')}
            {roleText}
          </p>
        </div>
      </div>

      <div className="admin-card-grid">
        {cards.map((card) => (
          <Link key={card.to + card.title} to={card.to} className="admin-card-link">
            <Card className="admin-card" hoverable>
              <div className="admin-card-inner">
                <span className="admin-card-icon">
                  <AdminIcon name={card.icon} />
                </span>
                <span className="admin-card-body">
                  <span className="admin-card-title">{card.title}</span>
                  <span className="admin-card-desc">{card.desc}</span>
                </span>
                {card.badge > 0 && (
                  <Tag color="red" className="admin-card-badge">{card.badge}</Tag>
                )}
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {isSuper && (
        <Card className="admin-panel" style={{ marginTop: 16 }}>
          <h2 className="admin-panel-title">
            <FontAwesomeIcon icon={faGear} aria-hidden="true" /> {t('adminDashboard.autoStatusFlow')}
          </h2>
          <Space wrap>
            <Button type="outline" onClick={() => runAutoStatus(autoCompleteMutation)}>
              <FontAwesomeIcon icon={faRotate} aria-hidden="true" /> {t('adminDashboard.autoMarkCompleted')}
            </Button>
            <Button type="outline" onClick={() => runAutoStatus(checkPremieresMutation)}>
              <FontAwesomeIcon icon={faFilm} aria-hidden="true" /> {t('adminDashboard.publishDuePremieres')}
            </Button>
          </Space>
          {statusMsg && (
            <Alert
              style={{ marginTop: 12 }}
              type={statusError ? 'error' : 'success'}
              content={statusMsg}
              showIcon
            />
          )}
        </Card>
      )}
    </>
  );
};

export default AdminDashboard;
