import React, { useState } from 'react';
import { formatApiError } from '../utils/errorMeta';
import {
  Alert,
  Button,
  Empty,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Tabs,
  Tag,
} from '@arco-design/web-react';
import AdminResponsiveTable from './AdminResponsiveTable';
import { assetUrl } from '../utils/apiBase';
import { useI18n } from '../contexts/I18nContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilm } from '@fortawesome/free-solid-svg-icons';
import ReviewStatusBadge from './ReviewStatusBadge';
import {
  useAllReviewsQuery,
  useAssignableReviewsQuery,
  usePendingReviewsQuery,
  useReviewCreatorsQuery,
  useSingleLinkReviewsQuery,
} from '../features/review/queries';
import {
  useApproveReview,
  useAssignReviewEditor,
  useDecideSingleLink,
  useRejectReview,
  useRemoveReviewEditor,
} from '../features/review/mutations';

const LinkReviewActions = ({ busy, onDecision }) => {
  const { t } = useI18n();
  const [note, setNote] = useState('');
  return (
    <Space direction="vertical">
      <Input value={note} onChange={setNote} placeholder={t('adminReview.reviewNotePlaceholder')} />
      <Space>
        <Popconfirm title={t('adminReview.publishLinks')} onOk={() => onDecision('approved', note)}>
          <Button type="primary" disabled={busy}>{t('adminReview.approve')}</Button>
        </Popconfirm>
        <Button status="danger" disabled={busy || !note.trim()} onClick={() => onDecision('rejected', note)}>
          {t('adminReview.reject')}
        </Button>
      </Space>
    </Space>
  );
};

const AdminReview = () => {
  const [activeTab, setActiveTab] = useState('pending');
  const [reviewNote, setReviewNote] = useState('');
  const [assignEpisodeId, setAssignEpisodeId] = useState('');
  const [assignEditorId, setAssignEditorId] = useState('');
  const [detailEpisode, setDetailEpisode] = useState(null);
  const [error, setError] = useState('');
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingPageSize, setPendingPageSize] = useState(20);
  const [linkPage, setLinkPage] = useState(1);
  const [linkPageSize, setLinkPageSize] = useState(20);
  const [allPage, setAllPage] = useState(1);
  const [allPageSize, setAllPageSize] = useState(20);
  const { t, locale } = useI18n();

  const pendingQuery = usePendingReviewsQuery(
    { page: pendingPage, pageSize: pendingPageSize },
    activeTab === 'pending',
  );
  const linksQuery = useSingleLinkReviewsQuery({
    page: linkPage,
    pageSize: linkPageSize,
  });
  const allQuery = useAllReviewsQuery(
    { page: allPage, pageSize: allPageSize },
    activeTab === 'all' || activeTab === 'assign',
  );
  const assignableQuery = useAssignableReviewsQuery(activeTab === 'assign');
  const creatorsQuery = useReviewCreatorsQuery();

  const approveMutation = useApproveReview();
  const rejectMutation = useRejectReview();
  const assignEditorMutation = useAssignReviewEditor();
  const removeEditorMutation = useRemoveReviewEditor();
  const decideLinkMutation = useDecideSingleLink();

  const pendingEpisodes = pendingQuery.data?.list || [];
  const linkEpisodes = linksQuery.data?.list || [];
  const allEpisodes = allQuery.data?.list || [];
  const assignableEpisodes = Array.isArray(assignableQuery.data) ? assignableQuery.data : [];
  const creators = Array.isArray(creatorsQuery.data) ? creatorsQuery.data : [];

  // toEpochMs 把后端 updatedAt（RFC3339 字符串）转为毫秒时间戳；非法输入返回 undefined
  //（JSON 序列化时剔除，后端对缺省 0 跳过绑定校验）。
  const toEpochMs = (value) => {
    const n = new Date(value).getTime();
    return Number.isFinite(n) ? n : undefined;
  };

  // 带附加视频的送审内容需要先打开详情确认，再提交通过。
  const hasVideoReview = (episode) => Boolean(episode.pendingChanges?.extraVideos || episode.extraVideos?.length);
  const handleApprove = async (episode) => {
    if (hasVideoReview(episode) && detailEpisode !== episode) {
      setDetailEpisode(episode);
      return;
    }
    setDetailEpisode(null);
    setError('');
    try {
      await approveMutation.mutateAsync({
        id: episode._id,
        payload: {
          mediaReview: true,
          note: reviewNote,
          expectedUpdatedAt: toEpochMs(episode.updatedAt),
        },
      });
      setReviewNote('');
    } catch (err) {
      setError(formatApiError(err, t('adminReview.reviewFailed')));
    }
  };

  // handleReject 与 approve 同源携带 expectedUpdatedAt（ADR-029：绑定必传，
  // 缺失即 400 REV0012）。失败后查询失效会刷新表格，让管理员看到最新内容。
  const handleReject = async (episode) => {
    if (!reviewNote.trim()) {
      setError(t('adminReview.rejectReasonRequired'));
      return;
    }
    setError('');
    try {
      await rejectMutation.mutateAsync({
        id: episode._id,
        payload: { note: reviewNote, expectedUpdatedAt: toEpochMs(episode.updatedAt) },
      });
      setReviewNote('');
    } catch (err) {
      setError(formatApiError(err, t('adminReview.reviewFailed')));
    }
  };

  const handleAssignEditor = async () => {
    if (!assignEpisodeId || !assignEditorId) {
      setError(t('adminReview.selectEpisodeAndCreator'));
      return;
    }
    setError('');
    try {
      await assignEditorMutation.mutateAsync({
        episodeId: assignEpisodeId,
        editorId: assignEditorId,
      });
      setAssignEpisodeId('');
      setAssignEditorId('');
    } catch (err) {
      setError(formatApiError(err, t('adminReview.assignFailed')));
    }
  };

  const handleRemoveEditor = async (episodeId, editorId) => {
    setError('');
    try {
      await removeEditorMutation.mutateAsync({ episodeId, editorId });
    } catch (err) {
      setError(formatApiError(err, t('adminReview.removeFailed')));
    }
  };
  const PENDING_DIFF_FIELDS = [
    { key: 'title', label: t('adminEpisodes.titleLabel') },
    { key: 'titleEn', label: t('adminEpisodes.englishName') },
    { key: 'description', label: t('adminEpisodes.descriptionLabel') },
    { key: 'descriptionEn', label: t('adminEpisodes.englishDescription') },
    { key: 'extraVideos', label: t('episode.extras') },
    { key: 'coverImage', label: t('adminEpisodes.coverImage') },
    { key: 'totalEpisodes', label: t('adminEpisodes.totalEpisodesLabel') },
    { key: 'currentEpisodes', label: t('adminReview.currentEpisodesLabel') },
    { key: 'status', label: t('adminEpisodes.statusLabel') },
    { key: 'category', label: t('adminReview.categories') },
    { key: 'tags', label: t('adminEpisodes.tags') },
    { key: 'updateDay', label: t('adminReview.updateDayLabel') },
    { key: 'premiereDate', label: <><FontAwesomeIcon icon={faFilm} aria-hidden="true" /> {t('adminEpisodes.premiereDate')}</> },
    { key: 'hideCreator', label: t('adminEpisodes.hideCreator') },
    { key: 'customAuthors', label: t('adminEpisodes.customAuthors') },
    { key: 'qqGroupLink', label: t('adminEpisodes.qqGroupLink') },
    { key: 'qqGroupNumber', label: t('adminEpisodes.qqGroupNumberLabel') },
  ];

  const renderMediaCover = (url) => url ? (
    <div style={{ marginBottom: 6, overflowWrap: 'anywhere', whiteSpace: 'normal' }}>
      <img src={assetUrl(url)} alt={t('adminEpisodes.videoCover')} loading="lazy"
        style={{ display: 'block', maxWidth: '100%', width: 160, objectFit: 'contain', borderRadius: 6 }} />
      <bdi dir="ltr">{url}</bdi>
    </div>
  ) : null;

  const renderPendingValue = (field, value) => {
    if (value === undefined) return '-';
    if (field === 'extraVideos') {
      return value?.length ? value.map((video, index) => (
        <div key={index} style={{ overflowWrap: 'anywhere', whiteSpace: 'normal', marginBlock: 8 }}>
          <strong>{t(`episode.${video.kind}`)} · {video.title}</strong>
          {renderMediaCover(video.coverImage)}
          <div><bdi dir="ltr">{video.url}</bdi></div>
        </div>
      )) : '—';
    }
    if (field === 'coverImage') {
      if (!value) return '-';
      return <img src={assetUrl(value)} alt="" style={{ width: 50, height: 75, objectFit: 'cover', borderRadius: 4, display: 'block' }} />;
    }
    if (field === 'hideCreator') return value ? t('common.yes') : t('common.no');
    if (field === 'status') {
      return value === 'ongoing' ? t('home.statusOngoing') : value === 'completed' ? t('home.statusCompleted') : t('home.statusUpcoming');
    }
    if (field === 'category' || field === 'tags') {
      return Array.isArray(value) ? (value.length > 0 ? value.join('、') : '-') : String(value);
    }
    if (field === 'totalEpisodes') {
      return value === null ? t('adminEpisodes.unknownTotalEpisodes') : String(value);
    }
    if (field === 'customAuthors') {
      return Array.isArray(value) ? t('adminReview.customAuthorsCount', { count: value.length }) : String(value);
    }
    if (field === 'premiereDate') {
      return value ? new Date(value).toLocaleString(locale) : '-';
    }
    if (value === null || value === '') return '-';
    return String(value);
  };

  const pendingChangesTagStyle = {
    display: 'inline-block',
    marginLeft: 4,
    padding: '2px 6px',
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 600,
    background: 'rgb(var(--orange-1))',
    color: 'rgb(var(--orange-7))',
    border: '1px solid rgb(var(--orange-3))',
  };

  const renderEpisodeTitle = (episode) => (
    <Button type="text" size="mini" style={{ padding: 0, height: 'auto' }} onClick={() => setDetailEpisode(episode)}>
      {episode.title}
    </Button>
  );

  const pendingColumns = [
    {
      title: t('adminReview.title'),
      dataIndex: 'title',
      render: (_, episode) => renderEpisodeTitle(episode),
    },
    {
      title: t('adminReview.creator'),
      dataIndex: ['createdBy', 'username'],
      width: 140,
      render: (value) => value || '-',
    },
    {
      title: t('adminReview.episodeCount'),
      width: 120,
      render: (_, episode) => (
        episode.totalEpisodes === null
          ? t('adminEpisodes.unknownTotalEpisodes')
          : `${episode.currentEpisodes}/${episode.totalEpisodes}`
      ),
    },
    {
      title: t('adminReview.status'),
      width: 200,
      render: (_, episode) => (
        <>
          <ReviewStatusBadge status={episode.reviewStatus || 'pending'} />
          {episode.hasPendingChanges && (
            <span style={pendingChangesTagStyle}>{t('adminReview.pendingChangesTag')}</span>
          )}
        </>
      ),
    },
    {
      title: t('adminReview.submitTime'),
      dataIndex: 'updatedAt',
      width: 130,
      render: (value) => new Date(value).toLocaleDateString(locale),
    },
    {
      title: t('adminReview.actions'),
      width: 260,
      render: (_, episode) => (
        <Space direction="vertical" size="mini" style={{ width: '100%' }}>
          <Input
            size="small"
            placeholder={t('adminReview.reviewNotePlaceholder')}
            value={reviewNote}
            onChange={setReviewNote}
          />
          <Space size="mini">
            <Button size="mini" type="primary" onClick={() => handleApprove(episode)}>
              {t('adminReview.approve')}
            </Button>
            <Button size="mini" status="danger" onClick={() => handleReject(episode)}>
              {t('adminReview.reject')}
            </Button>
          </Space>
        </Space>
      ),
    },
  ];

  const allColumns = [
    {
      title: t('adminReview.title'),
      dataIndex: 'title',
      render: (_, episode) => renderEpisodeTitle(episode),
    },
    {
      title: t('adminReview.creator'),
      dataIndex: ['createdBy', 'username'],
      width: 140,
      render: (value) => value || t('adminReview.system'),
    },
    {
      title: t('adminReview.reviewStatus'),
      width: 240,
      render: (_, episode) => (
        <>
          <ReviewStatusBadge status={episode.reviewStatus} />
          {episode.hasPendingChanges && (
            <span style={pendingChangesTagStyle}>{t('adminReview.pendingChangesTag')}</span>
          )}
          {episode.reviewNote && (
            <span style={{ fontSize: 11, color: 'var(--color-text-3)', marginLeft: 4 }}>({episode.reviewNote})</span>
          )}
        </>
      ),
    },
    {
      title: t('adminReview.authorizedEdit'),
      width: 260,
      render: (_, episode) => (
        episode.allowedEditors && episode.allowedEditors.length > 0 ? (
          <Space size="mini" wrap>
            {episode.allowedEditors.map((editor) => (
              <Tag key={editor._id} color="arcoblue" closable onClose={() => handleRemoveEditor(episode._id, editor._id)}>
                {editor.username}
              </Tag>
            ))}
          </Space>
        ) : (
          <span style={{ color: 'var(--color-text-3)', fontSize: 13 }}>{t('adminReview.none')}</span>
        )
      ),
    },
    {
      title: t('adminReview.actions'),
      width: 200,
      render: (_, episode) => (
        (episode.reviewStatus === 'pending' || episode.hasPendingChanges) ? (
          <Space size="mini">
            <Button size="mini" type="primary" onClick={() => handleApprove(episode)}>
              {t('adminReview.approve')}
            </Button>
            <Button size="mini" status="danger" onClick={() => handleReject(episode)}>
              {t('adminReview.reject')}
            </Button>
          </Space>
        ) : null
      ),
    },
  ];

  const diffColumns = [
    { title: t('adminReview.title'), dataIndex: 'label', width: 160 },
    { title: t('adminReview.currentLabel'), render: (_, row) => renderPendingValue(row.key, row.current) },
    { title: t('adminReview.newLabel'), render: (_, row) => renderPendingValue(row.key, row.next) },
  ];

  const diffRows = detailEpisode?.hasPendingChanges && detailEpisode?.pendingChanges
    ? PENDING_DIFF_FIELDS
      .filter((field) => detailEpisode.pendingChanges[field.key] !== undefined)
      .map((field) => ({
        key: field.key,
        label: field.label,
        current: detailEpisode[field.key],
        next: detailEpisode.pendingChanges[field.key],
      }))
    : [];

  const decideLinks = async (single, status, note) => {
    setError('');
    try {
      await decideLinkMutation.mutateAsync({
        id: single._id,
        payload: {
          mediaReview: true,
          revision: single.linkReview.revision,
          status,
          note: note.trim(),
        },
      });
      if (linkEpisodes.length === 1 && linkPage > 1) {
        setLinkPage(linkPage - 1);
      }
    } catch (err) {
      setError(formatApiError(err, t('adminReview.reviewFailed')));
    }
  };

  const renderLinks = (links, empty) => Object.keys(links || {}).length
    ? Object.entries(links).map(([name, url]) => (
      <div key={name} style={{ overflowWrap: 'anywhere', whiteSpace: 'normal' }}>
        <strong>{name}</strong><br /><bdi dir="ltr">{String(url)}</bdi>
      </div>
    ))
    : empty;

  const linkColumns = [
    { title: t('adminReview.title'), render: (_, row) => (
      <div><strong>{row.seriesTitle}</strong><br />{row.episodeLabel || row.episodeNumber} · {row.title}</div>
    ) },
    { title: t('adminReview.currentLabel'), render: (_, row) => (
      <>{renderMediaCover(row.coverImage)}{renderLinks(row.platformLinks, '—')}</>
    ) },
    { title: t('adminReview.newLabel'), render: (_, row) => (
      <>
        {row.linkReview.coverImage === ''
          ? <Tag color="red">{t('adminReview.removeCover')}</Tag>
          : renderMediaCover(row.linkReview.coverImage ?? row.coverImage)}
        {renderLinks(row.linkReview.links, Object.keys(row.platformLinks || {}).length
          ? <Tag color="red">{t('adminReview.removeLinks')}</Tag> : '—')}
      </>
    ) },
    { title: t('adminReview.actions'), width: 220, render: (_, row) => (
      <LinkReviewActions
        key={row.linkReview.revision}
        busy={decideLinkMutation.isPending}
        onDecision={(status, note) => decideLinks(row, status, note)}
      />
    ) },
  ];

  const currentQuery =
    activeTab === 'links' ? linksQuery : activeTab === 'pending' ? pendingQuery : allQuery;
  const queryError = currentQuery.isError ? formatApiError(currentQuery.error, '') : '';

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">{t('adminReview.reviewManagement')}</h1>
        </div>
      </div>

      <Tabs activeTab={activeTab} onChange={setActiveTab} className="admin-tabs">
        <Tabs.TabPane key="pending" title={`${t('adminReview.pendingReview')} (${pendingQuery.data?.total || 0})`} />
        <Tabs.TabPane key="links" title={`${t('adminReview.singleLinks')} (${linksQuery.data?.total || 0})`} />
        <Tabs.TabPane key="all" title={t('adminReview.allEpisodes')} />
        <Tabs.TabPane key="assign" title={t('adminReview.permissionAssignment')} />
      </Tabs>

      {(error || queryError) && (
        <Alert
          type="error"
          content={error || queryError}
          closable
          onClose={() => setError('')}
          style={{ marginBottom: 16 }}
        />
      )}

      {activeTab === 'links' && (
        <>
          <AdminResponsiveTable
            columns={linkColumns}
            data={linkEpisodes}
            loading={linksQuery.isLoading}
            pagination={false}
          />
          {(linksQuery.data?.total || 0) > linkPageSize && (
            <Pagination
              current={linkPage}
              pageSize={linkPageSize}
              total={linksQuery.data?.total || 0}
              onChange={(page, size) => {
                setLinkPage(page);
                setLinkPageSize(size);
              }}
            />
          )}
        </>
      )}

      {activeTab === 'pending' && (
        <>
          <AdminResponsiveTable
            rowKey="_id"
            columns={pendingColumns}
            data={pendingEpisodes}
            loading={pendingQuery.isLoading}
            pagination={false}
            scroll={{ x: 1000 }}
            noDataElement={<Empty description={t('adminReview.noPendingEpisodes')} />}
          />
          {(pendingQuery.data?.total || 0) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <Pagination
                current={pendingPage}
                pageSize={pendingPageSize}
                total={pendingQuery.data?.total || 0}
                showTotal
                onChange={(page, size) => {
                  setPendingPage(page);
                  setPendingPageSize(size);
                }}
              />
            </div>
          )}
        </>
      )}

      {activeTab === 'all' && (
        <>
          <AdminResponsiveTable
            rowKey="_id"
            columns={allColumns}
            data={allEpisodes}
            loading={allQuery.isLoading}
            pagination={false}
            scroll={{ x: 900 }}
            noDataElement={<Empty description={t('adminReview.noPendingEpisodes')} />}
          />
          {(allQuery.data?.total || 0) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <Pagination
                current={allPage}
                pageSize={allPageSize}
                total={allQuery.data?.total || 0}
                showTotal
                onChange={(page, size) => {
                  setAllPage(page);
                  setAllPageSize(size);
                }}
              />
            </div>
          )}
        </>
      )}

      {activeTab === 'assign' && (
        <div className="form-container" style={{ maxWidth: 600, margin: '0 auto' }}>
          <h3 style={{ marginBottom: 15 }}>{t('adminReview.assignEditPermission')}</h3>
          <p style={{ color: 'var(--color-text-2)', fontSize: 14, marginBottom: 15 }}>
            {t('adminReview.assignEditPermissionDesc')}
          </p>
          <div className="form-group">
            <label>{t('adminReview.selectEpisode')}</label>
            <Select
              showSearch
              value={assignEpisodeId}
              onChange={setAssignEpisodeId}
              placeholder={t('adminReview.selectEpisodePlaceholder')}
              style={{ width: '100%' }}
              options={assignableEpisodes.map((episode) => ({ value: episode._id, label: episode.title }))}
            />
          </div>
          <div className="form-group">
            <label>{t('adminReview.selectCreator')}</label>
            <Select
              showSearch
              value={assignEditorId}
              onChange={setAssignEditorId}
              placeholder={t('adminReview.selectCreatorPlaceholder')}
              style={{ width: '100%' }}
              options={creators.map((creator) => ({ value: creator._id, label: creator.username }))}
            />
          </div>
          <Button type="primary" loading={assignEditorMutation.isPending} onClick={handleAssignEditor}>
            {t('adminReview.assignPermission')}
          </Button>
        </div>
      )}

      <Modal
        visible={!!detailEpisode}
        onCancel={() => setDetailEpisode(null)}
        footer={null}
        style={{ width: 680 }}
        title={detailEpisode?.title}
      >
        {detailEpisode && (
          <div>
            {detailEpisode.coverImage && (
              <img
                src={assetUrl(detailEpisode.coverImage)}
                alt={detailEpisode.title}
                style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8, marginBottom: 16 }}
              />
            )}
            <p style={{ color: 'var(--color-text-2)', lineHeight: 1.6, marginBottom: 16 }}>
              {detailEpisode.description || t('adminReview.noDescription')}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 14 }}>
              <p><strong>{t('adminReview.episodes')}</strong>{detailEpisode.totalEpisodes === null ? t('adminEpisodes.unknownTotalEpisodes') : `${detailEpisode.currentEpisodes}/${detailEpisode.totalEpisodes}`}</p>
              <p><strong>{t('adminReview.status')}</strong>{detailEpisode.status === 'ongoing' ? t('home.statusOngoing') : detailEpisode.status === 'completed' ? t('home.statusCompleted') : t('home.statusUpcoming')}</p>
              <p><strong>{t('adminReview.categories')}</strong>{detailEpisode.category ? detailEpisode.category.join('、') : t('adminReview.none')}</p>
              <p><strong>{t('adminReview.views')}</strong>{detailEpisode.views}</p>
              <p><strong>{t('adminReview.creator')}</strong>{detailEpisode.createdBy ? detailEpisode.createdBy.username : t('adminReview.system')}</p>
              <p><strong>{t('adminReview.reviewStatus')}</strong><ReviewStatusBadge status={detailEpisode.reviewStatus} /></p>
            </div>

            {!!detailEpisode.extraVideos?.length && !detailEpisode.pendingChanges?.extraVideos && (
              <section>
                <h4>{t('episode.extras')}</h4>
                {renderPendingValue('extraVideos', detailEpisode.extraVideos)}
              </section>
            )}
            {detailEpisode.hasPendingChanges && detailEpisode.pendingChanges && (
              <div
                style={{
                  marginTop: 16,
                  padding: 14,
                  background: 'rgb(var(--orange-1))',
                  border: '1px solid rgb(var(--orange-3))',
                  borderRadius: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <span style={pendingChangesTagStyle}>{t('adminReview.pendingChangesTag')}</span>
                  <strong style={{ color: 'var(--color-text-1)' }}>{t('adminReview.pendingChangesTitle')}</strong>
                </div>
                <p style={{ fontSize: 13, color: 'var(--color-text-2)', marginBottom: 10, lineHeight: 1.5 }}>
                  {t('adminReview.pendingChangesDesc')}
                </p>
                <p style={{ fontSize: 13, marginBottom: 10 }}>
                  <strong>{t('adminReview.changeSummaryLabel')}：</strong>
                  {detailEpisode.pendingChangeSummary || t('adminReview.noChangeSummary')}
                </p>
                <AdminResponsiveTable
                  rowKey="key"
                  size="small"
                  columns={diffColumns}
                  data={diffRows}
                  pagination={false}
                  mobileActions={false}
                />
              </div>
            )}

            {hasVideoReview(detailEpisode) && (detailEpisode.hasPendingChanges || detailEpisode.reviewStatus === 'pending') && (
              <Button type="primary" onClick={() => handleApprove(detailEpisode)}>{t('adminReview.approve')}</Button>
            )}
            {detailEpisode.reviewNote && (
              <p style={{ fontSize: 13, color: 'var(--color-text-2)', marginTop: 12 }}>
                <strong>{t('adminReview.reviewNoteLabel')}</strong>{detailEpisode.reviewNote}
              </p>
            )}
            {detailEpisode.allowedEditors && detailEpisode.allowedEditors.length > 0 && (
              <p style={{ fontSize: 13, color: 'var(--color-text-2)', marginTop: 8 }}>
                <strong>{t('adminReview.authorizedEditLabel')}</strong>
                {detailEpisode.allowedEditors.map((editor) => editor.username).join('、')}
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminReview;
