import React, { useState, useEffect, useRef } from 'react';
import {
  Alert,
  Button,
  Form,
  Input,
} from '@arco-design/web-react';
import { formatApiError } from '../utils/errorMeta';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import ImageUploader from './ImageUploader';
import ReviewStatusBadge from './ReviewStatusBadge';
import { useI18n } from '../contexts/I18nContext';
import { useMyCreatorProfileQuery } from '../features/creatorProfile/queries';
import { useUpdateMyCreatorProfile } from '../features/creatorProfile/mutations';

const linksToArr = (links) => {
  if (!links) return [];
  const entries = links instanceof Map
    ? links.entries()
    : Array.isArray(links)
      ? links
      : Object.entries(links);
  return Array.from(entries).map(([name, url]) => ({ name, url }));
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
  const [form] = Form.useForm();
  const saving = updateProfileMutation.isPending;
  const [message, setMessage] = useState(null);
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
    form.setFieldsValue({
      displayName: src.displayName || '',
      avatar: src.avatar || '',
      bio: src.bio || '',
      socialLinks: linksToArr(src.socialLinks),
      qqGroupLink: src.qqGroupLink || '',
    });
    formInitialized.current = true;
  }, [profile, form]);

  const validateDisplayName = (value, callback) => {
    if (typeof value === 'string' && value.trim()) {
      callback();
      return;
    }
    callback(t('adminCreatorProfile.displayNameRequired'));
  };

  const validateOptionalHttpUrl = (value, callback) => {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text || /^https?:\/\//i.test(text)) {
      callback();
      return;
    }
    callback(t('adminCreatorProfile.invalidUrl'));
  };

  const validateAvatarUrl = (value, callback) => {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text || text.startsWith('/uploads/') || /^https?:\/\//i.test(text)) {
      callback();
      return;
    }
    callback(t('adminCreatorProfile.avatarUrlInvalid'));
  };

  const handleSave = async (values) => {
    setMessage(null);
    try {
      const linksObj = {};
      (values.socialLinks || []).forEach(item => {
        const name = (item?.name || '').trim();
        if (name) linksObj[name] = (item?.url || '').trim();
      });
      await updateProfileMutation.mutateAsync({
        displayName: values.displayName || '',
        avatar: values.avatar || '',
        bio: values.bio || '',
        socialLinks: linksObj,
        qqGroupLink: values.qqGroupLink || '',
      });
      setMessage({ type: 'success', text: t('adminCreatorProfile.saveSuccess') });
    } catch (err) {
      setMessage({ type: 'error', text: formatApiError(err, t('adminCreatorProfile.saveFailed')) });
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
          <Alert
            type="warning"
            content={t('adminCreatorProfile.pendingNotice')}
            style={{ marginBottom: '16px' }}
          />
        )}
        {reviewStatus === 'rejected' && (
          <Alert
            type="error"
            content={`${t('adminCreatorProfile.rejectedNotice')}${profile?.reviewNote ? `：${profile.reviewNote}` : ''}`}
            style={{ marginBottom: '16px' }}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          onSubmit={handleSave}
          onSubmitFailed={() => setMessage(null)}
          disabled={isPending}
        >
          <Form.Item
            label={t('adminCreatorProfile.displayName')}
            field="displayName"
            rules={[
              { required: true, message: t('adminCreatorProfile.displayNameRequired') },
              { validator: validateDisplayName },
            ]}
          >
            <Input placeholder={t('adminCreatorProfile.displayNamePlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('adminCreatorProfile.avatar')}
            field="avatar"
            rules={[{ validator: validateAvatarUrl }]}
          >
            <ImageUploader
              label=""
              aspectRatio={1}
              outputWidth={200}
              outputHeight={200}
            />
          </Form.Item>

          <Form.Item label={t('adminCreatorProfile.bio')} field="bio">
            <Input.TextArea
              rows={4}
              placeholder={t('adminCreatorProfile.bioPlaceholder')}
              style={{ resize: 'vertical' }}
            />
          </Form.Item>

          <Form.Item label={t('adminCreatorProfile.socialLinks')}>
            <Form.List field="socialLinks">
              {(fields, { add, remove }) => (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {fields.map(({ key, field }, index) => (
                    <div
                      key={key}
                      style={{
                        background: 'var(--hover-bg)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        padding: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                          {t('adminCreatorProfile.linkIndex')} {index + 1}
                        </span>
                        <Button
                          size="mini"
                          status="danger"
                          disabled={isPending}
                          onClick={() => remove(index)}
                        >
                          {t('adminCreatorProfile.delete')}
                        </Button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <Form.Item
                          field={`${field}.name`}
                          style={{ marginBottom: 0 }}
                          rules={[{ maxLength: 50, message: t('adminCreatorProfile.platformNameTooLong') }]}
                        >
                          <Input placeholder={t('adminCreatorProfile.platformNamePlaceholder')} />
                        </Form.Item>
                        <Form.Item
                          field={`${field}.url`}
                          style={{ marginBottom: 0 }}
                          rules={[{ validator: validateOptionalHttpUrl }]}
                        >
                          <Input placeholder={t('adminCreatorProfile.linkUrlPlaceholder')} />
                        </Form.Item>
                      </div>
                    </div>
                  ))}
                  <Button
                    type="dashed"
                    long
                    disabled={isPending}
                    onClick={() => add({ name: '', url: '' })}
                  >
                    {t('adminCreatorProfile.addSocialLink')}
                  </Button>
                </div>
              )}
            </Form.List>
          </Form.Item>

          <Form.Item
            label={t('adminCreatorProfile.qqGroupLink')}
            field="qqGroupLink"
            extra={t('adminCreatorProfile.qqGroupLinkHint')}
            rules={[{ validator: validateOptionalHttpUrl }]}
          >
            <Input placeholder={t('adminCreatorProfile.qqGroupLinkPlaceholder')} />
          </Form.Item>

          {message && (
            <Alert
              type={message.type}
              content={message.text}
              closable
              onClose={() => setMessage(null)}
              style={{ marginBottom: '16px' }}
            />
          )}

          <Button
            type="primary"
            htmlType="submit"
            loading={saving}
            disabled={saving || isPending}
          >
            {saving ? t('adminCreatorProfile.saving') : t('adminCreatorProfile.saveProfile')}
          </Button>
        </Form>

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
