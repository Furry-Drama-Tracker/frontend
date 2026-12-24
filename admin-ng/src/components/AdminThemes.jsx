import React, { useState, useCallback } from 'react';
import { formatApiError } from '../utils/errorMeta';
import { useCreate, useCustomMutation, useDelete, useList, useUpdate } from '@refinedev/core';
import { Link, useOutletContext } from 'react-router-dom';
import { Popconfirm } from '@arco-design/web-react';
import { assetUrl } from '../utils/apiBase';
import ThemeEditorModal, { computeThemeType, themeTypeBadge } from './ThemeEditorModal';
import { useI18n } from '../contexts/I18nContext';

/**
 * AdminThemes 主题管理页（/admin-ng/themes）。
 *
 * 主题 = 壁纸 + UI 图标组合包（仅壁纸 / 仅图标 / 全套）。
 *
 * 功能：
 *   - 主题列表（全部 / 系统 / 个人 / 待审核 筛选），含设默认（开关）、
 *     系统⇄个人切换、启用停用、删除；
 *   - 卡片展示类型徽章与壁纸缩略图；
 *   - 可视化创建/编辑主题（壁纸 + 图标组合，导入导出 JSON）。
 * 壁纸与图标素材均融入主题编辑器（素材库选择/上传），不再单独管理。
 */
const AdminThemes = () => {
  const { admin } = useOutletContext();
  const { t } = useI18n();
  const [filter, setFilter] = useState('all'); // all | system | personal | pending
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 编辑器状态。
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTheme, setEditingTheme] = useState(null); // null = 新建
  const [saving, setSaving] = useState(false);

  const notify = useCallback((msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  }, []);

  const { query: listQuery, result: listResult } = useList({
    resource: 'themes',
    pagination: { mode: 'off' },
  });

  const { mutateAsync: createTheme, mutation: createMutation } = useCreate();
  const { mutateAsync: updateTheme, mutation: updateMutation } = useUpdate();
  const { mutateAsync: adminUpdateTheme, mutation: adminUpdateMutation } = useCustomMutation();
  const { mutateAsync: deleteTheme, mutation: deleteMutation } = useDelete();

  const themes = listResult.data || [];
  const loading = listQuery.isLoading;

  if (!admin) return null;
  const isSuper = admin.role === 'superadmin';

  // ---- 操作 ----
  const openCreate = () => { setEditingTheme(null); setEditorOpen(true); };
  const openEdit = (theme) => { setEditingTheme(theme); setEditorOpen(true); };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingTheme) {
        await updateTheme({ resource: 'themes', id: editingTheme._id, values: payload });
        notify(t('adminThemes.updateSuccess'));
      } else {
        // 站点管理员在后台创建的直接是系统主题。
        await createTheme({ resource: 'themes', values: { ...payload, isSystem: isSuper } });
        notify(t('adminThemes.createSuccess'));
      }
      setEditorOpen(false);
    } catch (err) {
      setError(formatApiError(err, t('adminThemes.saveFailed')));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (theme) => {
    try {
      await deleteTheme({ resource: 'themes', id: theme._id });
      notify(t('adminThemes.deleteSuccess'));
    } catch (err) {
      setError(formatApiError(err, t('adminThemes.deleteFailed')));
    }
  };

  // 默认主题开关：开启 = 设为站点默认（全站唯一，未选主题的用户自动套用）；
  // 关闭 = 取消默认（站点可以没有任何默认主题）。
  const handleSetDefault = async (theme, wantDefault) => {
    try {
      await adminUpdateTheme({
        url: `/api/themes/${theme._id}/admin`,
        method: 'put',
        values: { isDefault: !!wantDefault },
      });
      notify(wantDefault ? t('adminThemes.defaultSuccess') : t('adminThemes.defaultCleared'));
    } catch (err) {
      setError(formatApiError(err, t('adminThemes.defaultFailed')));
    }
  };

  const handleToggleEnabled = async (theme) => {
    try {
      await adminUpdateTheme({
        url: `/api/themes/${theme._id}/admin`,
        method: 'put',
        values: { enabled: !theme.enabled },
      });
    } catch (err) {
      setError(formatApiError(err, t('adminThemes.opFailed')));
    }
  };

  const handleToggleSystem = async (theme) => {
    const toSystem = !theme.isSystem;
    try {
      await adminUpdateTheme({
        url: `/api/themes/${theme._id}/admin`,
        method: 'put',
        values: { isSystem: toSystem },
      });
      notify(t('adminThemes.classChangeSuccess'));
    } catch (err) {
      setError(formatApiError(err, t('adminThemes.opFailed')));
    }
  };

  // ---- 列表筛选 ----
  const filtered = themes.filter((th) => {
    if (filter === 'system') return th.isSystem;
    if (filter === 'personal') return !th.isSystem;
    if (filter === 'pending') return th.status === 'pending';
    return true;
  });

  const statusBadge = (th) => {
    if (th.isDefault) return { text: t('adminThemes.badgeDefault'), bg: 'var(--primary-bg)', fg: 'var(--primary)' };
    if (th.status === 'pending') return { text: t('adminThemes.badgePending'), bg: 'var(--warning-bg)', fg: 'var(--warning-text)' };
    if (th.status === 'rejected') return { text: t('adminThemes.badgeRejected'), bg: 'var(--destructive-bg)', fg: 'var(--destructive-text)' };
    if (th.isSystem) return { text: t('adminThemes.badgeSystem'), bg: 'var(--success-bg)', fg: 'var(--success-text)' };
    return { text: t('adminThemes.badgePersonal'), bg: 'var(--hover-bg)', fg: 'var(--text-secondary)' };
  };

  const filterTabs = [
    { key: 'all', label: t('adminThemes.filterAll') },
    { key: 'system', label: t('adminThemes.filterSystem') },
    { key: 'personal', label: t('adminThemes.filterPersonal') },
    { key: 'pending', label: t('adminThemes.filterPending') },
  ];

  const toSystemConfirm = (th) => (!th.isSystem
    ? t('adminThemes.toSystemConfirm', { name: th.name })
    : t('adminThemes.toPersonalConfirm', { name: th.name }));

  return (
    <div className="admin-panel">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">{t('adminThemes.title')}</h1>
        </div>
      </div>

      {error && <div className="error-message" style={{ marginBottom: '15px' }}>{error}</div>}
      {success && (
        <div style={{
          marginBottom: '15px', padding: '10px', background: 'var(--success-bg-strong)',
          border: '1px solid var(--success-border)', borderRadius: '6px', color: 'var(--success-text)',
        }}>{success}</div>
      )}

      <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {filterTabs.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  style={{
                    padding: '6px 14px', borderRadius: '8px', fontSize: '13px', cursor: 'pointer',
                    background: filter === f.key ? 'var(--primary-bg)' : 'var(--hover-bg)',
                    color: filter === f.key ? 'var(--primary)' : 'var(--foreground)',
                    border: filter === f.key ? '1px solid var(--primary-border)' : '1px solid var(--border)',
                    fontWeight: filter === f.key ? 600 : 400,
                  }}
                >{f.label}</button>
              ))}
            </div>
            {isSuper && (
              <button className="btn" onClick={openCreate}>+ {t('adminThemes.create')}</button>
            )}
          </div>

          {loading ? (
            <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>{t('common.loading')}</div>
          ) : filtered.length === 0 ? (
            <div style={{
              padding: '60px', textAlign: 'center', color: 'var(--text-secondary)',
              background: 'var(--card)', borderRadius: '12px', border: '1px solid var(--border)',
            }}>{t('adminThemes.empty')}</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
              {filtered.map((th) => {
                const badge = statusBadge(th);
                const type = computeThemeType(th);
                const typeBadge = themeTypeBadge(type, t);
                const iconEntries = Object.entries(th.icons || {});
                return (
                  <div key={th._id} style={{
                    background: 'var(--card)', borderRadius: '12px', border: '1px solid var(--border)',
                    padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px',
                    opacity: th.enabled || !th.isSystem ? 1 : 0.55,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {th.name}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                          <span style={{
                            fontSize: '10px', padding: '1px 7px', borderRadius: '999px', fontWeight: 600,
                            background: typeBadge.bg, color: typeBadge.fg, whiteSpace: 'nowrap',
                          }}>{typeBadge.icon} {typeBadge.text}</span>
                        </div>
                      </div>
                      <span style={{
                        fontSize: '11px', padding: '2px 10px', borderRadius: '999px',
                        background: badge.bg, color: badge.fg, fontWeight: 600, flexShrink: 0,
                      }}>{badge.text}</span>
                    </div>

                    {/* 壁纸缩略预览 */}
                    {(th.wallpaperThumb || th.wallpaperUrl) && (
                      <div style={{
                        aspectRatio: '21 / 9', borderRadius: '8px', border: '1px solid var(--border)',
                        backgroundImage: `url(${assetUrl(th.wallpaperThumb || th.wallpaperUrl)})`,
                        backgroundSize: 'cover', backgroundPosition: 'center',
                      }} />
                    )}

                    {/* 图标数量（图标引擎已下线，不再渲染图标预览） */}
                    {iconEntries.length > 0 ? (
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{t('themeEditor.iconsCount', { count: iconEntries.length })}</div>
                    ) : (
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{t('adminThemes.noContent')}</div>
                    )}

                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {th.description || t('adminThemes.noDesc')}
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: 'auto' }}>
                      <button className="btn" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => openEdit(th)}>
                        {t('common.edit')}
                      </button>
                      {isSuper && th.isSystem && (
                        <button
                          type="button"
                          title={t('adminThemes.defaultToggle')}
                          disabled={!th.enabled && !th.isDefault}
                          onClick={() => handleSetDefault(th, !th.isDefault)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                            background: 'none', border: 'none', cursor: 'pointer', padding: '5px 2px',
                            fontSize: '12px', fontWeight: 600,
                            color: th.isDefault ? 'var(--primary)' : 'var(--text-secondary)',
                            opacity: (!th.enabled && !th.isDefault) ? 0.5 : 1,
                            flexShrink: 0,
                          }}
                        >
                          <span style={{
                            width: '40px', height: '22px', borderRadius: '11px', flexShrink: 0, boxSizing: 'border-box',
                            background: th.isDefault ? 'var(--primary)' : 'var(--hover-bg)',
                            border: th.isDefault ? 'none' : '1px solid var(--border)',
                            position: 'relative', transition: 'background 0.2s',
                          }}>
                            <span style={{
                              position: 'absolute', top: th.isDefault ? '2px' : '1px', left: th.isDefault ? '21px' : '2px',
                              width: '18px', height: '18px', borderRadius: '50%', background: 'var(--btn-text)',
                              transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                            }} />
                          </span>
                          {t('adminThemes.defaultToggleLabel')}
                        </button>
                      )}
                      {th.isSystem && (
                        <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => handleToggleEnabled(th)}>
                          {th.enabled ? t('common.disable') : t('common.enable')}
                        </button>
                      )}
                      {th.status === 'pending' && (
                        <Link to="/admin-ng/theme-review" className="btn" style={{ padding: '5px 10px', fontSize: '12px', background: 'var(--warning-bg-strong)', borderColor: 'var(--warning-border)', color: 'var(--warning-text)', textDecoration: 'none' }}>
                          {t('adminThemes.goReview')}
                        </Link>
                      )}
                      {isSuper && (
                        <Popconfirm
                          title={toSystemConfirm(th)}
                          onOk={() => handleToggleSystem(th)}
                        >
                          <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '12px' }}>
                            {th.isSystem ? t('adminThemes.toPersonal') : t('adminThemes.toSystem')}
                          </button>
                        </Popconfirm>
                      )}
                      <Popconfirm
                        title={t('adminThemes.deleteConfirm', { name: th.name })}
                        onOk={() => handleDelete(th)}
                      >
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '5px 10px', fontSize: '12px', color: 'var(--destructive-text)', borderColor: 'var(--destructive-border)' }}
                        >
                          {t('common.delete')}
                        </button>
                      </Popconfirm>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
      </div>

      {/* 主题编辑器 */}
      <ThemeEditorModal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        initial={editingTheme ? {
          name: editingTheme.name,
          description: editingTheme.description,
          wallpaperUrl: editingTheme.wallpaperUrl || '',
          wallpaperThumb: editingTheme.wallpaperThumb || '',
          accentColor: editingTheme.accentColor || '',
        } : null}
        onSave={handleSave}
        saving={saving}
        title={editingTheme ? t('adminThemes.editTitle', { name: editingTheme.name }) : t('adminThemes.createTitle')}
      />
    </div>
  );
};

export default AdminThemes;
