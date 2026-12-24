import React, { useState, useEffect, useRef } from 'react';
import { formatApiError } from '../utils/errorMeta';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import ImageUploader from './ImageUploader';
import ReviewStatusBadge from './ReviewStatusBadge';
import { useI18n } from '../contexts/I18nContext';
import { useMyCreatorProfileQuery } from '../features/creatorProfile/queries';
import { useUpdateMyCreatorProfile } from '../features/creatorProfile/mutations';

const linksToArr = (links) => {
  if (!links) return [];
  const obj = (typeof links === 'object' && !(links instanceof Map))
    ? links
    : Object.fromEntries(links);
  return Object.entries(obj).map(([name, url]) => ({ name, url }));
};

const AdminCreatorProfile = () => {
  const { admin } = useOutletContext();
  const isAllowedRole = admin && ['creator', 'admin', 'superadmin'].includes(admin.role);
  const {
    data: profile,
    isError: isProfileError,
    error: profileError,
  } = useMyCreatorProfileQuery(!!isAllowedRole);
  const updateProfileMutation = useUpdateMyCreatorProfile();
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [bio, setBio] = useState('');
  const [socialLinks, setSocialLinks] = useState([]);
  const [qqGroupLink, setQqGroupLink] = useState('');
  const saving = updateProfileMutation.isPending;
  const [message, setMessage] = useState('');
  const formInitialized = useRef(false);
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    if (!admin) return;
    if (admin.role !== 'creator' && admin.role !== 'admin' && admin.role !== 'superadmin') {
      navigate('/admin-ng/dashboard', { replace: true });
    }
  }, [admin, navigate]);

  useEffect(() => {
    if (isProfileError) console.error('获取创作者主页失败', profileError);
  }, [isProfileError, profileError]);

  // 仅在首次拿到主页数据时同步到表单；保存后的缓存更新/后台刷新不再覆盖正在编辑的内容。
  useEffect(() => {
    if (!profile || formInitialized.current) return;
    // 若有待审核/被拒的修改，表单展示待审核内容（便于创作者继续编辑重提）
    const hasPending = (profile.reviewStatus === 'pending' || profile.reviewStatus === 'rejected')
      && profile.pendingChanges && profile.pendingChanges.displayName;
    const src = hasPending ? profile.pendingChanges : profile;
    setDisplayName(src.displayName || '');
    setAvatar(src.avatar || '');
    setBio(src.bio || '');
    setSocialLinks(linksToArr(src.socialLinks));
    setQqGroupLink(src.qqGroupLink || '');
    formInitialized.current = true;
  }, [profile]);

  const handleSave = async () => {
    setMessage('');
    try {
      const linksObj = {};
      socialLinks.forEach(item => {
        if (item.name.trim()) linksObj[item.name.trim()] = item.url.trim();
      });
      await updateProfileMutation.mutateAsync({
        displayName, avatar, bio, socialLinks: linksObj, qqGroupLink
      });
      setMessage(t('adminCreatorProfile.saveSuccess'));
    } catch (err) {
      setMessage(formatApiError(err, t('adminCreatorProfile.saveFailed')));
    }
  };

  if (!admin) return null;

  const reviewStatus = profile?.reviewStatus;
  const isPending = reviewStatus === 'pending';

  return (
    <div className="admin-panel">
      <div className="admin-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h1 className="admin-page-title">{t('adminCreatorProfile.title')}</h1>
          {reviewStatus && <ReviewStatusBadge status={reviewStatus} />}
        </div>
      </div>

      <div className="form-container" style={{maxWidth: '700px', margin: '0 auto'}}>
        {/* 审核状态提示 */}
        {reviewStatus === 'pending' && (
          <div style={{
            padding: '12px 16px', borderRadius: '8px', marginBottom: '16px',
            background: 'var(--warning-bg)', color: 'var(--warning-text)',
            border: '1px solid var(--warning-border)', fontSize: '13px'
          }}>{t('adminCreatorProfile.pendingNotice')}</div>
        )}
        {reviewStatus === 'rejected' && (
          <div style={{
            padding: '12px 16px', borderRadius: '8px', marginBottom: '16px',
            background: 'var(--destructive-bg)', color: 'var(--destructive-text)',
            border: '1px solid var(--destructive-border)', fontSize: '13px'
          }}>
            {t('adminCreatorProfile.rejectedNotice')}
            {profile?.reviewNote ? `：${profile.reviewNote}` : ''}
          </div>
        )}

        <div className="form-group">
          <label>{t('adminCreatorProfile.displayName')}</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={t('adminCreatorProfile.displayNamePlaceholder')}
            disabled={isPending}
          />
        </div>

        <div className="form-group">
          <label>{t('adminCreatorProfile.avatar')}</label>
          <ImageUploader
            value={avatar}
            onChange={setAvatar}
            label=""
            aspectRatio={1}
            outputWidth={200}
            outputHeight={200}
            disabled={isPending}
          />
        </div>

        <div className="form-group">
          <label>{t('adminCreatorProfile.bio')}</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t('adminCreatorProfile.bioPlaceholder')}
            rows={4}
            disabled={isPending}
            style={{width: '100%', padding: '10px', borderRadius: '8px', background: 'var(--card)', color: 'var(--foreground)', border: '1px solid var(--border)', resize: 'vertical'}}
          />
        </div>

        <div className="form-group">
          <label>{t('adminCreatorProfile.socialLinks')}</label>
          <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
            {socialLinks.map((item, index) => (
              <div key={index} style={{
                background: 'var(--hover-bg)', border: '1px solid var(--border)',
                borderRadius: '8px', padding: '12px'
              }}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px'}}>
                  <span style={{fontSize: '13px', color: 'var(--text-secondary)'}}>{t('adminCreatorProfile.linkIndex')} {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => setSocialLinks(socialLinks.filter((_, i) => i !== index))}
                    disabled={isPending}
                    style={{
                      background: 'var(--destructive-bg)', border: '1px solid var(--destructive-border)',
                      color: 'var(--destructive-text)', borderRadius: '6px', padding: '4px 10px',
                      cursor: isPending ? 'not-allowed' : 'pointer', fontSize: '12px', lineHeight: 1,
                      opacity: isPending ? 0.5 : 1
                    }}
                  >{t('adminCreatorProfile.delete')}</button>
                </div>
                <div style={{display: 'flex', flexDirection: 'column', gap: '6px'}}>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => {
                      const newList = [...socialLinks];
                      newList[index] = {...newList[index], name: e.target.value};
                      setSocialLinks(newList);
                    }}
                    placeholder={t('adminCreatorProfile.platformNamePlaceholder')}
                    style={{width: '100%'}}
                    disabled={isPending}
                  />
                  <input
                    type="text"
                    value={item.url}
                    onChange={(e) => {
                      const newList = [...socialLinks];
                      newList[index] = {...newList[index], url: e.target.value};
                      setSocialLinks(newList);
                    }}
                    placeholder={t('adminCreatorProfile.linkUrlPlaceholder')}
                    style={{width: '100%'}}
                    disabled={isPending}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setSocialLinks([...socialLinks, { name: '', url: '' }])}
              disabled={isPending}
              style={{
                background: 'var(--primary-bg-subtle)', border: '1px dashed var(--primary)',
                color: 'var(--primary)', borderRadius: '8px', padding: '10px',
                cursor: isPending ? 'not-allowed' : 'pointer', fontSize: '14px',
                opacity: isPending ? 0.5 : 1
              }}
            >{t('adminCreatorProfile.addSocialLink')}</button>
          </div>
        </div>

        <div className="form-group">
          <label>{t('adminCreatorProfile.qqGroupLink')}</label>
          <input
            type="text"
            value={qqGroupLink}
            onChange={(e) => setQqGroupLink(e.target.value)}
            placeholder={t('adminCreatorProfile.qqGroupLinkPlaceholder')}
            disabled={isPending}
          />
          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '4px' }}>{t('adminCreatorProfile.qqGroupLinkHint')}</p>
        </div>

        {message && (
          <div style={{
            padding: '10px 16px', borderRadius: '8px', marginBottom: '16px',
            background: message.includes(t('adminCreatorProfile.successKeyword')) ? 'var(--success-bg)' : 'var(--destructive-bg)',
            color: message.includes(t('adminCreatorProfile.successKeyword')) ? 'var(--success-text)' : 'var(--destructive-text)',
            border: `1px solid ${message.includes(t('adminCreatorProfile.successKeyword')) ? 'var(--success-border)' : 'var(--destructive-border)'}`
          }}>{message}</div>
        )}

        <button className="btn" onClick={handleSave} disabled={saving || isPending}>
          {saving ? t('adminCreatorProfile.saving') : t('adminCreatorProfile.saveProfile')}
        </button>

        {profile && (
          <div style={{marginTop: '20px', padding: '16px', background: 'var(--primary-bg-subtle)', borderRadius: '8px', border: '1px solid var(--primary-border-subtle)'}}>
            <p style={{margin: '0 0 8px 0', fontSize: '14px', color: 'var(--foreground)'}}>
              <strong>{t('adminCreatorProfile.profileLinkLabel')}</strong>
              <Link
                to={`/creator/${admin._id}`}
                style={{color: 'var(--primary)', textDecoration: 'none', marginLeft: '8px'}}
              >{t('adminCreatorProfile.viewMyProfile')}</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminCreatorProfile;
