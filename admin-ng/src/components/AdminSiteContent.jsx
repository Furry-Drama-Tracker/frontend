import React, { useState, useEffect } from 'react';
import { formatApiError } from '../utils/errorMeta';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { assetUrl } from '../utils/apiBase';
import ImageUploader from './ImageUploader';
import SystemWallpaperManager from './SystemWallpaperManager';
import { useI18n } from '../contexts/I18nContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft, faBox, faClipboard, faComment, faCopyright, faDesktop, faEye,
  faFloppyDisk, faGlobe, faHashtag, faHeart, faIdBadge, faImage, faMasksTheater,
  faMobileScreenButton, faPalette, faPenToSquare, faPlus, faRobot, faShieldHalved,
  faTag, faWandMagicSparkles, faXmark,
} from '@fortawesome/free-solid-svg-icons';
import {
  Alert, Button, Card, ColorPicker, DatePicker, Form, Input, Space, Tabs, Tag,
} from '@arco-design/web-react';
import '@arco-design/web-react/es/ColorPicker/style/index.css';
import '@arco-design/web-react/es/DatePicker/style/index.css';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { useSiteContentsQuery } from '../features/siteContent/queries';
import { useUpdateSiteContent } from '../features/siteContent/mutations';

const LANGS = [
  { code: 'zh', label: '中文', flag: '🇨🇳' },
  { code: 'en', label: 'English', flag: '🇺🇸' },
];

const SETTINGS_BACKGROUND_DEFAULTS = {
  backgroundImage: '',
  backgroundEnabled: false,
  backgroundOpacity: 30,
  backgroundBlur: 0,
};

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;
const HEX3_RE = /^#[0-9a-fA-F]{3}$/;

const getLocKey = (field, lang) => lang === 'zh' ? field : `${field}${lang.charAt(0).toUpperCase() + lang.slice(1)}`;
const getLocVal = (data, field, lang) => data[getLocKey(field, lang)] || '';

const parseI18nContent = (raw) => {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && ('zh' in parsed || 'en' in parsed)) {
      return { zh: parsed.zh || '', en: parsed.en || '' };
    }
  } catch (e) {
    // Legacy plain-text content is kept in the Chinese slot.
  }
  return { zh: raw || '', en: '' };
};

const parseJsonObject = (raw) => {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch (e) {
    // Malformed content falls back to defaults.
  }
  return {};
};

const FieldLabel = ({ icon, children }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
    {icon && <FontAwesomeIcon icon={icon} style={{ fontSize: 13 }} aria-hidden="true" />}
    {children}
  </span>
);

const SectionTitle = ({ icon, title, description }) => (
  <div style={{ margin: '24px 0 12px 0' }}>
    <h4 style={{ margin: '0 0 6px 0', color: 'var(--foreground)', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
      {icon && <FontAwesomeIcon icon={icon} style={{ fontSize: 14 }} aria-hidden="true" />}
      {title}
    </h4>
    {description && <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{description}</p>}
  </div>
);

const TranslationNotice = ({ lang, t }) => (
  <div style={{
    background: 'var(--primary-bg-subtle)', border: '1px solid var(--primary-border-subtle)',
    borderRadius: 12, padding: 16, marginBottom: 20,
  }}>
    <h4 style={{ margin: '0 0 8px 0', color: 'var(--foreground)', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
      <FontAwesomeIcon icon={faGlobe} style={{ fontSize: 14 }} aria-hidden="true" /> {lang.flag} {lang.label} {t('adminContent.translationTitle')}
    </h4>
    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
      {t('adminContent.translationDesc', { lang: lang.label })}
    </p>
  </div>
);

const PreviewCard = ({ title, children }) => (
  <div style={{
    background: 'var(--primary-bg-subtle)', border: '1px solid var(--primary-border-subtle)',
    borderRadius: 12, padding: 20, marginTop: 20,
  }}>
    <h4 style={{ margin: '0 0 12px 0', color: 'var(--foreground)', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
      <FontAwesomeIcon icon={faEye} style={{ fontSize: 14 }} aria-hidden="true" /> {title}
    </h4>
    {children}
  </div>
);

// ColorPicker emits normalized hex strings (alpha disabled) and does not call
// onChange on mount. The text draft is kept locally so typing a partial hex
// value does not get overwritten by the picker's normalization.
const ColorField = ({ id, value = '', onChange, fallback = '#000000' }) => {
  const [text, setText] = useState(value || '');

  useEffect(() => {
    setText(value || '');
  }, [value]);

  const handleTextChange = (next) => {
    setText(next);
    if (HEX6_RE.test(next)) onChange?.(next);
  };

  const handleBlur = () => {
    const trimmed = text.trim();
    if (HEX3_RE.test(trimmed)) {
      const expanded = `#${trimmed.slice(1).split('').map((c) => `${c}${c}`).join('')}`;
      setText(expanded);
      onChange?.(expanded);
    } else if (!HEX6_RE.test(trimmed)) {
      setText(value || '');
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
      <ColorPicker
        value={value || fallback}
        onChange={(color) => {
          setText(color);
          onChange?.(color);
        }}
        disabledAlpha
      />
      <Input
        id={id}
        value={text}
        onChange={handleTextChange}
        onBlur={handleBlur}
        onPressEnter={handleBlur}
        placeholder={fallback}
        style={{ flex: 1, maxWidth: 240 }}
      />
    </div>
  );
};

// Form.Item clones this single child and injects value/onChange; the extra
// reference block is rendered above the actual input.
const LocalizedControl = ({ id, value = '', onChange, reference, multiline, rows = 3, placeholder }) => (
  <>
    {reference && (
      <div style={{
        marginBottom: 8, padding: '10px 12px', borderRadius: 8,
        background: 'var(--hover-bg)', border: '1px solid var(--border)',
        fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6,
        maxHeight: 160, overflow: 'auto',
      }}>
        <span style={{
          display: 'inline-block', marginBottom: 4, padding: '0 6px',
          background: 'var(--card)', fontSize: 10, color: 'var(--text-tertiary)',
          border: '1px solid var(--border)', borderRadius: 3,
        }}>🇨🇳 {reference.label}</span>
        <div>{reference.text}</div>
      </div>
    )}
    {multiline ? (
      <Input.TextArea id={id} value={value} onChange={onChange} placeholder={placeholder} rows={rows} />
    ) : (
      <Input id={id} value={value} onChange={onChange} placeholder={placeholder} />
    )}
  </>
);

const AdminSiteContent = () => {
  const { t } = useI18n();
  const { refreshSettings } = useSiteSettings();
  const { admin } = useOutletContext();
  const {
    data: contents = [],
    isLoading: contentsLoading,
    isError: contentsError,
    error: contentsErrorObj,
  } = useSiteContentsQuery(admin?.role === 'superadmin');
  const updateSiteContentMutation = useUpdateSiteContent();
  const [form] = Form.useForm();
  const [editingKey, setEditingKey] = useState(null);
  const [editLang, setEditLang] = useState('zh');
  const [aboutUpdates, setAboutUpdates] = useState([]);
  const [aboutChangelog, setAboutChangelog] = useState([]);
  const [settingsBackground, setSettingsBackground] = useState({ ...SETTINGS_BACKGROUND_DEFAULTS });
  const [newUpdate, setNewUpdate] = useState('');
  const [changelogInputs, setChangelogInputs] = useState({});
  const [editingChangelogIdx, setEditingChangelogIdx] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const saving = updateSiteContentMutation.isPending;
  const navigate = useNavigate();

  useEffect(() => {
    if (!admin) return;
    if (admin.role !== 'superadmin') {
      navigate('/admin-ng/dashboard', { replace: true });
    }
  }, [admin, navigate]);

  useEffect(() => {
    if (contentsError) console.error(t('adminContent.fetchFailed'), contentsErrorObj);
  }, [contentsError, contentsErrorObj, t]);

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  };

  const startEdit = (item) => {
    setEditingKey(item.key);
    setEditLang('zh');
    setMessage('');
    setNewUpdate('');
    setChangelogInputs({});
    setEditingChangelogIdx(null);
    form.resetFields();

    const base = { title: item.title || '' };
    let values;

    if (item.key === 'about') {
      const data = parseJsonObject(item.content);
      setAboutUpdates((Array.isArray(data.updates) ? data.updates : []).map((u) => (
        typeof u === 'string'
          ? { content: u, date: '' }
          : { content: u?.content || '', date: u?.date || '' }
      )));
      setAboutChangelog(Array.isArray(data.changelog) ? data.changelog : []);
      values = {
        ...base,
        banner: data.banner || '',
        logo: data.logo || '',
        description: data.description || '',
        version: data.version || '1.0.0',
        icp: data.icp || '',
        policeRecord: data.policeRecord || '',
        aiDisclaimer: data.aiDisclaimer || t('site.aiDisclaimer'),
        copyright: data.copyright || t('site.copyright'),
        descriptionEn: data.descriptionEn || '',
        aiDisclaimerEn: data.aiDisclaimerEn || '',
        copyrightEn: data.copyrightEn || '',
      };
    } else if (item.key === 'settings') {
      const data = parseJsonObject(item.content);
      setSettingsBackground({
        backgroundImage: data.backgroundImage || '',
        backgroundEnabled: !!data.backgroundEnabled,
        backgroundOpacity: data.backgroundOpacity !== undefined ? data.backgroundOpacity : 30,
        backgroundBlur: data.backgroundBlur !== undefined ? data.backgroundBlur : 0,
      });
      values = {
        ...base,
        siteName: data.siteName || t('site.defaultName'),
        navLogo: data.navLogo || '',
        welcomeTitle: data.welcomeTitle || t('site.welcomeTitle'),
        welcomeSubtitle: data.welcomeSubtitle || t('site.welcomeSubtitle'),
        favicon: data.favicon || '',
        browserTitle: data.browserTitle || t('site.defaultName'),
        siteNameEn: data.siteNameEn || '',
        welcomeTitleEn: data.welcomeTitleEn || '',
        welcomeSubtitleEn: data.welcomeSubtitleEn || '',
        browserTitleEn: data.browserTitleEn || '',
        pwaName: data.pwaName || '',
        pwaShortName: data.pwaShortName || '',
        pwaDescription: data.pwaDescription || '',
        pwaIcon192: data.pwaIcon192 || '',
        pwaIcon512: data.pwaIcon512 || '',
        pwaMaskableIcon: data.pwaMaskableIcon || '',
        pwaBackgroundColor: data.pwaBackgroundColor || '#111113',
        pwaThemeColor: data.pwaThemeColor || '#1777ff',
      };
    } else {
      const i18n = parseI18nContent(item.content);
      values = { ...base, contentZh: i18n.zh, contentEn: i18n.en };
    }

    form.setFieldsValue(values);
    setFormValues(values);
  };

  const goBackToList = () => {
    setEditingKey(null);
    setMessage('');
  };

  const handleSave = async () => {
    setMessage('');
    try {
      // Read from the form store (not the validation values) so fields that
      // belong to the inactive language tab are still included.
      const values = form.getFields();
      let contentToSave;

      if (editingKey === 'about') {
        contentToSave = JSON.stringify({
          banner: values.banner || '',
          logo: values.logo || '',
          description: values.description || '',
          version: values.version || '1.0.0',
          updates: aboutUpdates,
          changelog: aboutChangelog,
          icp: values.icp || '',
          policeRecord: values.policeRecord || '',
          aiDisclaimer: values.aiDisclaimer || '',
          copyright: values.copyright || '',
          descriptionEn: values.descriptionEn || '',
          aiDisclaimerEn: values.aiDisclaimerEn || '',
          copyrightEn: values.copyrightEn || '',
        });
      } else if (editingKey === 'settings') {
        contentToSave = JSON.stringify({
          siteName: values.siteName || '',
          navLogo: values.navLogo || '',
          welcomeTitle: values.welcomeTitle || '',
          welcomeSubtitle: values.welcomeSubtitle || '',
          favicon: values.favicon || '',
          browserTitle: values.browserTitle || '',
          siteNameEn: values.siteNameEn || '',
          welcomeTitleEn: values.welcomeTitleEn || '',
          welcomeSubtitleEn: values.welcomeSubtitleEn || '',
          browserTitleEn: values.browserTitleEn || '',
          pwaName: values.pwaName || '',
          pwaShortName: values.pwaShortName || '',
          pwaDescription: values.pwaDescription || '',
          pwaIcon192: values.pwaIcon192 || '',
          pwaIcon512: values.pwaIcon512 || '',
          pwaMaskableIcon: values.pwaMaskableIcon || '',
          pwaBackgroundColor: values.pwaBackgroundColor || '#111113',
          pwaThemeColor: values.pwaThemeColor || '#1777ff',
          backgroundImage: settingsBackground.backgroundImage || '',
          backgroundEnabled: !!settingsBackground.backgroundEnabled,
          backgroundOpacity: settingsBackground.backgroundOpacity !== undefined ? settingsBackground.backgroundOpacity : 30,
          backgroundBlur: settingsBackground.backgroundBlur !== undefined ? settingsBackground.backgroundBlur : 0,
        });
      } else {
        contentToSave = JSON.stringify({ zh: values.contentZh || '', en: values.contentEn || '' });
      }

      await updateSiteContentMutation.mutateAsync({
        key: editingKey,
        payload: { title: values.title || '', content: contentToSave },
      });
      showMessage(t('adminContent.saveSuccess'), 'success');
      // 保存站点设置后刷新前端缓存，使导航栏标题、欢迎语、PWA 等立即生效
      if (editingKey === 'settings') {
        refreshSettings();
      }
    } catch (err) {
      showMessage(formatApiError(err, t('adminContent.saveFailed')), 'error');
    }
  };

  const addUpdate = () => {
    if (!newUpdate.trim()) return;
    const today = new Date().toISOString().split('T')[0];
    const items = newUpdate
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ content: s, date: today }));
    if (items.length > 0) {
      setAboutUpdates((prev) => [...prev, ...items]);
    }
    setNewUpdate('');
  };

  const updateUpdateItem = (index, patch) => {
    setAboutUpdates((prev) => prev.map((u, i) => (i === index ? { ...u, ...patch } : u)));
  };

  const removeUpdate = (index) => {
    setAboutUpdates((prev) => prev.filter((_, i) => i !== index));
  };

  const publishChangelog = () => {
    if (aboutUpdates.length === 0) {
      showMessage(t('adminContent.addUpdatesFirst'), 'warning');
      return;
    }
    const version = form.getFieldValue('version') || '1.0.0';
    // 从更新对象中提取内容字符串，保持 changelog items 为字符串数组
    const updateContents = aboutUpdates.map((u) => u.content).filter((s) => typeof s === 'string' && s.trim());
    if (updateContents.length === 0) {
      showMessage(t('adminContent.addUpdatesFirst'), 'warning');
      return;
    }
    const newEntry = {
      version,
      date: new Date().toISOString().split('T')[0],
      items: updateContents,
    };
    const existing = aboutChangelog.find((c) => c.version === version);
    let newChangelog;
    if (existing) {
      const existingItems = existing.items || [];
      const mergedItems = [...existingItems, ...updateContents.filter((item) => !existingItems.includes(item))];
      const updatedEntry = { ...existing, items: mergedItems };
      newChangelog = aboutChangelog.map((c) => (c.version === version ? updatedEntry : c));
    } else {
      newChangelog = [newEntry, ...aboutChangelog];
    }
    setAboutChangelog(newChangelog);
    setAboutUpdates([]);
    setNewUpdate('');
    showMessage(t('adminContent.versionLogPublished', { version }), 'success');
  };

  const updateChangelogEntry = (index, patch) => {
    setAboutChangelog((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  };

  const updateChangelogItem = (entryIdx, itemIdx, value) => {
    setAboutChangelog((prev) => prev.map((c, ci) => (
      ci === entryIdx
        ? { ...c, items: (c.items || []).map((it, ii) => (ii === itemIdx ? value : it)) }
        : c
    )));
  };

  const removeChangelogEntry = (index) => {
    setAboutChangelog((prev) => prev.filter((_, i) => i !== index));
    setEditingChangelogIdx(null);
    setChangelogInputs({});
  };

  const removeChangelogItem = (entryIdx, itemIdx) => {
    const remainingItems = ((aboutChangelog[entryIdx]?.items) || []).length - 1;
    setAboutChangelog((prev) => prev
      .map((c, ci) => (
        ci === entryIdx
          ? { ...c, items: (c.items || []).filter((_, ii) => ii !== itemIdx) }
          : c
      ))
      .filter((c) => (c.items || []).length > 0));
    if (remainingItems <= 0) {
      setEditingChangelogIdx(null);
      setChangelogInputs({});
    } else {
      setChangelogInputs((prev) => ({ ...prev, [entryIdx]: '' }));
    }
  };

  const appendChangelogItems = (entryIdx) => {
    const val = (changelogInputs[entryIdx] || '').trim();
    if (!val) return;
    const items = val.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    setAboutChangelog((prev) => prev.map((c, ci) => (
      ci === entryIdx ? { ...c, items: [...(c.items || []), ...items] } : c
    )));
    setChangelogInputs((prev) => ({ ...prev, [entryIdx]: '' }));
  };

  const renderEnglishField = (icon, label, field, placeholder, multiline = false) => {
    const locKey = getLocKey(field, 'en');
    const zhValue = formValues[field] || '';
    return (
      <Form.Item
        label={<FieldLabel icon={icon}>{label}（🇺🇸 English）</FieldLabel>}
        field={locKey}
      >
        <LocalizedControl
          reference={zhValue ? { label: t('adminContent.chineseRef'), text: zhValue } : null}
          multiline={multiline}
          placeholder={placeholder || t('adminContent.translationPlaceholder')}
        />
      </Form.Item>
    );
  };

  const renderChangelogEditor = () => (
    <>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '4px 0 12px 0', lineHeight: 1.6 }}>
        {t('adminContent.changelogDesc')}
      </p>

      <div style={{
        padding: 14, borderRadius: 10, marginBottom: 12,
        background: 'var(--primary-bg-subtle)', border: '1px solid var(--primary-border-subtle)',
      }}>
        <h4 style={{ margin: '0 0 10px 0', fontSize: 13, color: 'var(--foreground)' }}>
          {t('adminContent.currentVersionUpdates')}
        </h4>
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', marginBottom: 10 }}>
          <Input.TextArea
            value={newUpdate}
            onChange={(val) => setNewUpdate(val)}
            placeholder={t('adminContent.updateInputPlaceholder')}
            rows={2}
            style={{ flex: 1, minWidth: 0 }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                addUpdate();
              }
            }}
          />
          <Button
            type="primary"
            icon={<FontAwesomeIcon icon={faPlus} aria-hidden="true" />}
            aria-label={t('adminContent.add')}
            onClick={addUpdate}
          />
        </div>
        <p style={{ fontSize: 11, color: 'var(--text-tertiary)', margin: '4px 0 0 0' }}>
          {t('adminContent.updateMultilineHint')}
        </p>
      </div>

      {aboutUpdates.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
          {aboutUpdates.map((item, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Input
                value={item.content}
                onChange={(val) => updateUpdateItem(index, { content: val })}
                style={{ flex: 1, minWidth: 160 }}
              />
              <DatePicker
                value={item.date || ''}
                format="YYYY-MM-DD"
                onChange={(val) => updateUpdateItem(index, { date: val || '' })}
                style={{ width: 140 }}
              />
              <Button
                status="danger"
                type="text"
                icon={<FontAwesomeIcon icon={faXmark} aria-hidden="true" />}
                aria-label={t('common.delete')}
                onClick={() => removeUpdate(index)}
              />
            </div>
          ))}
        </div>
      )}

      <Button
        type="primary"
        icon={<FontAwesomeIcon icon={faBox} aria-hidden="true" />}
        onClick={publishChangelog}
      >
        {t('adminContent.publishVersionLog', { version: formValues.version || '1.0.0' })}
      </Button>

      {aboutChangelog.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: 13, color: 'var(--foreground)' }}>
            {t('adminContent.historyChangelog')}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {aboutChangelog.map((entry, idx) => {
              const isEditing = editingChangelogIdx === idx;
              const items = entry.items || [];
              return (
                <div key={idx} style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--hover-bg)' }}>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 12px', borderBottom: '1px solid var(--border)',
                    background: 'var(--glass-bg)', flexWrap: 'wrap', gap: 6,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {isEditing ? (
                        <>
                          <Input
                            size="small"
                            value={entry.version}
                            onChange={(val) => updateChangelogEntry(idx, { version: val })}
                            style={{ width: 110 }}
                          />
                          <DatePicker
                            size="small"
                            value={entry.date || ''}
                            format="YYYY-MM-DD"
                            onChange={(val) => updateChangelogEntry(idx, { date: val || '' })}
                            style={{ width: 140 }}
                          />
                        </>
                      ) : (
                        <>
                          <Tag size="small" color="arcoblue">v{entry.version}</Tag>
                          <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>{entry.date}</span>
                        </>
                      )}
                      {idx === 0 && <Tag size="small" color="green">{t('adminContent.latest')}</Tag>}
                    </div>
                    <Space size="mini">
                      <Button size="mini" onClick={() => setEditingChangelogIdx(isEditing ? null : idx)}>
                        {isEditing ? t('adminContent.doneEdit') : t('adminContent.edit')}
                      </Button>
                      <Button
                        size="mini"
                        status="danger"
                        type="text"
                        icon={<FontAwesomeIcon icon={faXmark} aria-hidden="true" />}
                        aria-label={t('common.delete')}
                        onClick={() => removeChangelogEntry(idx)}
                      />
                    </Space>
                  </div>
                  <div style={{ padding: '8px 12px' }}>
                    {items.map((item, i) => (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'flex-start', gap: 6,
                        padding: '4px 0',
                        borderBottom: i < items.length - 1 ? '1px dashed var(--border)' : 'none',
                      }}>
                        {isEditing ? (
                          <Input
                            size="small"
                            value={item}
                            onChange={(val) => updateChangelogItem(idx, i, val)}
                            style={{ flex: 1 }}
                          />
                        ) : (
                          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, flex: 1, wordBreak: 'break-all' }}>
                            • {item}
                          </span>
                        )}
                        <Button
                          size="mini"
                          status="danger"
                          type="text"
                          icon={<FontAwesomeIcon icon={faXmark} aria-hidden="true" />}
                          aria-label={t('common.delete')}
                          onClick={() => removeChangelogItem(idx, i)}
                        />
                      </div>
                    ))}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, paddingTop: 6, borderTop: '1px dashed var(--border)', alignItems: 'flex-end' }}>
                      <Input.TextArea
                        value={changelogInputs[idx] || ''}
                        onChange={(val) => setChangelogInputs((prev) => ({ ...prev, [idx]: val }))}
                        placeholder={t('adminContent.appendInputPlaceholder')}
                        rows={2}
                        style={{ flex: 1, minWidth: 0 }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault();
                            appendChangelogItems(idx);
                          }
                        }}
                      />
                      <Button
                        type="primary"
                        icon={<FontAwesomeIcon icon={faPlus} aria-hidden="true" />}
                        aria-label={t('adminContent.add')}
                        onClick={() => appendChangelogItems(idx)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );

  const renderAboutEditor = () => {
    const currentLang = LANGS.find((l) => l.code === editLang);

    if (editLang !== 'zh') {
      const description = getLocVal(formValues, 'description', editLang) || formValues.description || '';
      const copyright = getLocVal(formValues, 'copyright', editLang) || formValues.copyright || '';
      const aiDisclaimer = getLocVal(formValues, 'aiDisclaimer', editLang) || formValues.aiDisclaimer || '';
      return (
        <div>
          <TranslationNotice lang={currentLang} t={t} />
          {renderEnglishField(faPenToSquare, t('adminContent.siteDesc'), 'description', t('adminContent.siteDescPlaceholder'), true)}
          {renderEnglishField(faRobot, t('adminContent.aiDisclaimer'), 'aiDisclaimer', t('adminContent.aiDisclaimerPlaceholder'))}
          {renderEnglishField(faCopyright, t('adminContent.copyright'), 'copyright', t('adminContent.copyrightPlaceholder'))}

          <PreviewCard title={`${t('adminContent.pagePreview')}（${currentLang.label}）`}>
            <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card)' }}>
              {(formValues.banner || '') && (
                <div style={{ height: 100, overflow: 'hidden' }}>
                  <img src={assetUrl(formValues.banner)} alt="Banner" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
              <div style={{ textAlign: 'center', padding: '20px 16px' }}>
                {(formValues.logo || '') && (
                  <img src={assetUrl(formValues.logo)} alt="Logo" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover', marginBottom: 10 }} />
                )}
                <h3 style={{ margin: '0 0 4px 0', color: 'var(--foreground)', fontSize: 15 }}>{t('adminContent.aboutUs')}</h3>
                {description && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: 12, margin: '6px 0 0 0', lineHeight: 1.5 }}>{description}</p>
                )}
                {(formValues.version || '') && (
                  <p style={{ color: 'var(--text-tertiary)', fontSize: 11, margin: '6px 0 0 0' }}>{t('adminContent.version')} {formValues.version}</p>
                )}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 10, fontSize: 10, color: 'var(--text-tertiary)' }}>
                  {copyright && <p style={{ margin: '1px 0' }}>{copyright}</p>}
                  {aiDisclaimer && <p style={{ margin: '1px 0', fontStyle: 'italic' }}>{aiDisclaimer}</p>}
                </div>
              </div>
            </div>
          </PreviewCard>
        </div>
      );
    }

    return (
      <div>
        <Form.Item
          field="banner"
          label={<FieldLabel icon={faImage}>{t('adminContent.bannerImage')}</FieldLabel>}
          help={t('adminContent.bannerImageDesc')}
        >
          <ImageUploader label="" aspectRatio={3} outputWidth={1200} outputHeight={400} />
        </Form.Item>

        <Form.Item
          field="logo"
          label={<FieldLabel icon={faTag}>{t('adminContent.siteLogo')}</FieldLabel>}
          help={t('adminContent.siteLogoDesc')}
        >
          <ImageUploader label="" aspectRatio={1} outputWidth={200} outputHeight={200} />
        </Form.Item>

        <Form.Item
          field="description"
          label={<FieldLabel icon={faPenToSquare}>{t('adminContent.siteDesc')}</FieldLabel>}
        >
          <Input.TextArea rows={3} placeholder={t('adminContent.siteDescPlaceholder')} />
        </Form.Item>

        <Form.Item
          field="version"
          label={<FieldLabel icon={faHashtag}>{t('adminContent.versionNumber')}</FieldLabel>}
        >
          <Input placeholder="e.g., 1.0.0" />
        </Form.Item>

        <Form.Item label={<FieldLabel icon={faClipboard}>{t('adminContent.changelog')}</FieldLabel>}>
          <div>{renderChangelogEditor()}</div>
        </Form.Item>

        <Form.Item
          field="icp"
          label={<FieldLabel icon={faGlobe}>{t('adminContent.icpFiling')}</FieldLabel>}
        >
          <Input placeholder={t('adminContent.icpPlaceholder')} />
        </Form.Item>

        <Form.Item
          field="policeRecord"
          label={<FieldLabel icon={faShieldHalved}>{t('adminContent.policeFiling')}</FieldLabel>}
        >
          <Input placeholder={t('adminContent.policePlaceholder')} />
        </Form.Item>

        <Form.Item
          field="aiDisclaimer"
          label={<FieldLabel icon={faRobot}>{t('adminContent.aiDisclaimer')}</FieldLabel>}
        >
          <Input placeholder={t('adminContent.aiDisclaimerPlaceholder')} />
        </Form.Item>

        <Form.Item field="copyright" label={<span>© {t('adminContent.copyright')}</span>}>
          <Input placeholder={t('adminContent.copyrightPlaceholder')} />
        </Form.Item>

        <PreviewCard title={t('adminContent.pagePreview')}>
          <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card)' }}>
            {(formValues.banner || '') && (
              <div style={{ height: 100, overflow: 'hidden' }}>
                <img src={assetUrl(formValues.banner)} alt="Banner" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            )}
            <div style={{ textAlign: 'center', padding: '20px 16px' }}>
              {(formValues.logo || '') && (
                <img src={assetUrl(formValues.logo)} alt="Logo" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover', marginBottom: 10 }} />
              )}
              <h3 style={{ margin: '0 0 4px 0', color: 'var(--foreground)', fontSize: 15 }}>{t('adminContent.aboutUs')}</h3>
              {(formValues.description || '') && (
                <p style={{ color: 'var(--text-secondary)', fontSize: 12, margin: '6px 0 0 0', lineHeight: 1.5 }}>{formValues.description}</p>
              )}
              {(formValues.version || '') && (
                <p style={{ color: 'var(--text-tertiary)', fontSize: 11, margin: '6px 0 0 0' }}>{t('adminContent.version')} {formValues.version}</p>
              )}
              {aboutChangelog.length > 0 && (
                <div style={{ textAlign: 'left', marginTop: 10 }}>
                  <p style={{ color: 'var(--foreground)', fontSize: 12, fontWeight: 600, margin: '0 0 4px 0' }}>{t('adminContent.updateLog')}</p>
                  {aboutChangelog.slice(0, 2).map((entry, idx) => (
                    <div key={idx} style={{ marginBottom: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--primary-light)' }}>v{entry.version}</span>
                      <span style={{ fontSize: 10, color: 'var(--text-tertiary)', marginLeft: 4 }}>{entry.date}</span>
                      <ul style={{ color: 'var(--text-secondary)', fontSize: 11, lineHeight: 1.5, paddingLeft: 14, margin: '2px 0 0 0' }}>
                        {(entry.items || []).map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 10, fontSize: 10, color: 'var(--text-tertiary)' }}>
                {(formValues.copyright || '') && <p style={{ margin: '1px 0' }}>{formValues.copyright}</p>}
                {(formValues.icp || '') && <p style={{ margin: '1px 0' }}>{formValues.icp}</p>}
                {(formValues.policeRecord || '') && <p style={{ margin: '1px 0' }}>{formValues.policeRecord}</p>}
                {(formValues.aiDisclaimer || '') && <p style={{ margin: '1px 0', fontStyle: 'italic' }}>{formValues.aiDisclaimer}</p>}
              </div>
            </div>
          </div>
        </PreviewCard>
      </div>
    );
  };

  const renderSettingsEditor = () => {
    const currentLang = LANGS.find((l) => l.code === editLang);

    if (editLang !== 'zh') {
      const siteName = getLocVal(formValues, 'siteName', editLang) || formValues.siteName || t('adminContent.siteName');
      const welcomeTitle = getLocVal(formValues, 'welcomeTitle', editLang) || formValues.welcomeTitle || t('adminContent.welcomeTitle');
      const welcomeSubtitle = getLocVal(formValues, 'welcomeSubtitle', editLang) || formValues.welcomeSubtitle || t('adminContent.welcomeSubtitle');
      return (
        <div>
          <TranslationNotice lang={currentLang} t={t} />
          {renderEnglishField(faPenToSquare, t('adminContent.siteName'), 'siteName', 'e.g., Furry Drama Hub')}
          {renderEnglishField(faWandMagicSparkles, t('adminContent.welcomeTitle'), 'welcomeTitle', 'e.g., Welcome to Furry Drama Hub')}
          {renderEnglishField(faComment, t('adminContent.welcomeSubtitle'), 'welcomeSubtitle', 'e.g., Discover and track your favorite dramas')}
          {renderEnglishField(faGlobe, t('adminContent.browserTitle'), 'browserTitle', 'e.g., Furry Drama Hub')}

          <PreviewCard title={`${t('adminContent.effectPreview')}（${currentLang.label}）`}>
            <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                {(formValues.navLogo || '') && (
                  <img src={assetUrl(formValues.navLogo)} alt="Logo" style={{ width: 28, height: 28, borderRadius: 4, objectFit: 'cover' }} />
                )}
                <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--foreground)' }}>{siteName}</span>
              </div>
              <div style={{ textAlign: 'center', padding: '24px 16px' }}>
                <h3 style={{ margin: '0 0 6px 0', color: 'var(--foreground)', fontSize: 16 }}>{welcomeTitle}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 12, margin: 0 }}>{welcomeSubtitle}</p>
              </div>
            </div>
          </PreviewCard>
        </div>
      );
    }

    return (
      <div>
        <SectionTitle
          icon={faGlobe}
          title={t('adminContent.browserTab')}
          description={t('adminContent.browserTabDesc')}
        />

        <Form.Item
          field="favicon"
          label={<FieldLabel icon={faImage}>{t('adminContent.favicon')}</FieldLabel>}
          help={t('adminContent.faviconHint')}
        >
          <ImageUploader label="" aspectRatio={1} outputWidth={32} outputHeight={32} />
        </Form.Item>

        <Form.Item
          field="browserTitle"
          label={t('adminContent.browserTitleLabel')}
          help={t('adminContent.browserTitleHint')}
        >
          <Input placeholder={t('adminContent.browserTitlePlaceholder')} />
        </Form.Item>

        <div style={{
          marginTop: 16, padding: 12, borderRadius: 8,
          background: 'var(--card)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{
            width: 16, height: 16, borderRadius: 3, overflow: 'hidden',
            background: (formValues.favicon || '') ? 'transparent' : 'var(--hover-bg-strong)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            {(formValues.favicon || '') ? (
              <img src={assetUrl(formValues.favicon)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <FontAwesomeIcon icon={faGlobe} style={{ fontSize: 10 }} aria-hidden="true" />
            )}
          </div>
          <span style={{ fontSize: 13, color: 'var(--foreground)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {formValues.browserTitle || t('adminContent.browserTitle')}
          </span>
        </div>

        <Form.Item
          field="navLogo"
          label={<FieldLabel icon={faTag}>{t('adminContent.navLogo')}</FieldLabel>}
          help={t('adminContent.navLogoDesc')}
        >
          <ImageUploader label="" aspectRatio={1} outputWidth={64} outputHeight={64} />
        </Form.Item>

        <Form.Item
          field="siteName"
          label={<FieldLabel icon={faPenToSquare}>{t('adminContent.siteNameLabel')}</FieldLabel>}
          help={t('adminContent.siteNameHint')}
        >
          <Input placeholder={t('adminContent.siteNamePlaceholder')} />
        </Form.Item>

        <Form.Item
          field="welcomeTitle"
          label={<FieldLabel icon={faWandMagicSparkles}>{t('adminContent.welcomeTitleLabel')}</FieldLabel>}
        >
          <Input placeholder={t('adminContent.welcomeTitlePlaceholder')} />
        </Form.Item>

        <Form.Item
          field="welcomeSubtitle"
          label={<FieldLabel icon={faComment}>{t('adminContent.welcomeSubtitleLabel')}</FieldLabel>}
        >
          <Input placeholder={t('adminContent.welcomeSubtitlePlaceholder')} />
        </Form.Item>

        <PreviewCard title={t('adminContent.effectPreview')}>
          <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              {(formValues.navLogo || '') && (
                <img src={assetUrl(formValues.navLogo)} alt="Logo" style={{ width: 28, height: 28, borderRadius: 4, objectFit: 'cover' }} />
              )}
              <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--foreground)' }}>
                {formValues.siteName || t('adminContent.siteName')}
              </span>
            </div>
            <div style={{ textAlign: 'center', padding: '24px 16px' }}>
              <h3 style={{ margin: '0 0 6px 0', color: 'var(--foreground)', fontSize: 16 }}>{formValues.welcomeTitle || t('adminContent.welcomeTitle')}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 12, margin: 0 }}>{formValues.welcomeSubtitle || t('adminContent.welcomeSubtitle')}</p>
            </div>
          </div>
        </PreviewCard>

        <SectionTitle
          icon={faMobileScreenButton}
          title={t('adminContent.pwaSection')}
          description={t('adminContent.pwaSectionDesc')}
        />

        <Form.Item
          field="pwaName"
          label={<FieldLabel icon={faIdBadge}>{t('adminContent.pwaNameLabel')}</FieldLabel>}
          help={t('adminContent.pwaNameHint')}
        >
          <Input placeholder={t('adminContent.pwaNamePlaceholder')} />
        </Form.Item>

        <Form.Item
          field="pwaShortName"
          label={<FieldLabel icon={faTag}>{t('adminContent.pwaShortNameLabel')}</FieldLabel>}
          help={t('adminContent.pwaShortNameHint')}
        >
          <Input placeholder={t('adminContent.pwaShortNamePlaceholder')} maxLength={12} />
        </Form.Item>

        <Form.Item
          field="pwaDescription"
          label={<FieldLabel icon={faPenToSquare}>{t('adminContent.pwaDescriptionLabel')}</FieldLabel>}
        >
          <Input.TextArea rows={2} placeholder={t('adminContent.pwaDescriptionPlaceholder')} />
        </Form.Item>

        <Form.Item
          field="pwaThemeColor"
          label={<FieldLabel icon={faPalette}>{t('adminContent.pwaThemeColorLabel')}</FieldLabel>}
          help={t('adminContent.pwaThemeColorHint')}
        >
          <ColorField fallback="#1777ff" />
        </Form.Item>

        <Form.Item
          field="pwaBackgroundColor"
          label={<FieldLabel icon={faHeart}>{t('adminContent.pwaBackgroundColorLabel')}</FieldLabel>}
          help={t('adminContent.pwaBackgroundColorHint')}
        >
          <ColorField fallback="#111113" />
        </Form.Item>

        <Form.Item
          field="pwaIcon192"
          label={<FieldLabel icon={faImage}>{t('adminContent.pwaIcon192Label')}</FieldLabel>}
          help={t('adminContent.pwaIcon192Hint')}
        >
          <ImageUploader label="" aspectRatio={1} outputWidth={192} outputHeight={192} />
        </Form.Item>

        <Form.Item
          field="pwaIcon512"
          label={<FieldLabel icon={faDesktop}>{t('adminContent.pwaIcon512Label')}</FieldLabel>}
          help={t('adminContent.pwaIcon512Hint')}
        >
          <ImageUploader label="" aspectRatio={1} outputWidth={512} outputHeight={512} />
        </Form.Item>

        <Form.Item
          field="pwaMaskableIcon"
          label={<FieldLabel icon={faMasksTheater}>{t('adminContent.pwaMaskableIconLabel')}</FieldLabel>}
          help={t('adminContent.pwaMaskableIconHint')}
        >
          <ImageUploader label="" aspectRatio={1} outputWidth={512} outputHeight={512} />
        </Form.Item>

        <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: 'var(--card)', border: '1px solid var(--border)' }}>
          <h5 style={{ margin: '0 0 8px 0', fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <FontAwesomeIcon icon={faEye} style={{ fontSize: 12 }} aria-hidden="true" /> {t('adminContent.pwaPreview')}
          </h5>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {(formValues.pwaIcon192 || formValues.pwaIcon512) && (
              <img
                src={assetUrl(formValues.pwaIcon512 || formValues.pwaIcon192)}
                alt="PWA Icon"
                style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover', border: `2px solid ${formValues.pwaThemeColor || '#1777ff'}` }}
              />
            )}
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--foreground)' }}>{formValues.pwaName || t('adminContent.pwaNamePlaceholder')}</div>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{formValues.pwaShortName || t('adminContent.pwaShortNamePlaceholder')}</div>
            </div>
          </div>
        </div>

        {/* ===== 系统壁纸库管理（主题素材库；站点背景已由默认主题壁纸提供） ===== */}
        <SystemWallpaperManager />
      </div>
    );
  };

  const renderContentEditor = () => {
    const currentLang = LANGS.find((l) => l.code === editLang);
    const isZh = editLang === 'zh';
    const label = isZh
      ? t('adminContent.contentLabel')
      : `${t('adminContent.contentLabel')}（${currentLang.flag} ${currentLang.label}）`;
    return (
      <Form.Item label={label} field={isZh ? 'contentZh' : 'contentEn'}>
        <LocalizedControl
          multiline
          rows={20}
          reference={!isZh && formValues.contentZh
            ? { label: t('adminContent.chineseRef'), text: formValues.contentZh }
            : null}
          placeholder={isZh
            ? t('adminContent.contentPlaceholder')
            : t('adminContent.contentTranslationPlaceholder', { lang: currentLang.label })}
        />
      </Form.Item>
    );
  };

  const renderLangTabs = () => {
    const enFilled = editingKey === 'about'
      ? !!(formValues.descriptionEn || '').trim()
      : editingKey === 'settings'
        ? !!(formValues.siteNameEn || '').trim()
        : !!(formValues.contentEn || '').trim();
    return (
      <Tabs
        type="rounded"
        activeTab={editLang}
        onChange={(key) => setEditLang(key)}
        style={{ marginBottom: 20 }}
      >
        {LANGS.map((l) => (
          <Tabs.TabPane
            key={l.code}
            title={(
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span>{l.flag}</span>
                <span>{l.label}</span>
                {l.code === 'en' && (
                  <Tag size="small" color={enFilled ? 'green' : 'gray'}>
                    {enFilled ? t('adminContent.filled') : t('adminContent.notFilled')}
                  </Tag>
                )}
              </span>
            )}
          />
        ))}
      </Tabs>
    );
  };

  if (!admin) return null;

  if (editingKey) {
    return (
      <div className="admin-panel">
        <div className="admin-page-header">
          <div>
            <h1 className="admin-page-title">{t('adminContent.contentManagement')}</h1>
          </div>
        </div>

        <div className="form-container" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <Button
            onClick={goBackToList}
            icon={<FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />}
            style={{ marginBottom: 20 }}
          >
            {t('adminContent.backToList')}
          </Button>

          <Form
            form={form}
            layout="vertical"
            onSubmit={handleSave}
            onValuesChange={(_, allValues) => setFormValues(allValues)}
            onSubmitFailed={() => setMessage('')}
          >
            <Form.Item
              label={t('adminContent.titleLabel')}
              field="title"
              rules={[{ required: true, message: t('common.requiredFields') }]}
            >
              <Input />
            </Form.Item>

            {renderLangTabs()}

            {editingKey === 'about'
              ? renderAboutEditor()
              : editingKey === 'settings'
                ? renderSettingsEditor()
                : renderContentEditor()}

            {message && (
              <Alert
                type={messageType}
                content={message}
                closable
                onClose={() => setMessage('')}
                style={{ marginBottom: 16 }}
              />
            )}

            <Button
              type="primary"
              htmlType="submit"
              loading={saving}
              icon={<FontAwesomeIcon icon={faFloppyDisk} aria-hidden="true" />}
            >
              {saving ? t('adminContent.saving') : t('adminContent.saveBtn')}
            </Button>
          </Form>
        </div>
      </div>
    );
  }

  // ===== 站点内容列表渲染 =====
  return (
    <div className="admin-panel">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">{t('adminContent.contentManagement')}</h1>
        </div>
      </div>

      {contentsError && (
        <Alert
          type="error"
          content={formatApiError(contentsErrorObj, t('adminContent.fetchFailed'))}
          style={{ marginBottom: 16 }}
        />
      )}

      {contentsLoading ? (
        <Alert type="info" content={t('common.loading')} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {contents.filter((item) => item.key !== 'email').map((item) => (
            <Card
              key={item.key}
              hoverable
              style={{ cursor: 'pointer' }}
              onClick={() => startEdit(item)}
            >
              <h3 style={{ margin: '0 0 8px 0', color: 'var(--foreground)' }}>{item.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '0 0 12px 0' }}>
                {item.key === 'about'
                  ? t('adminContent.aboutDesc')
                  : item.key === 'settings'
                    ? t('adminContent.settingsDesc')
                    : item.key === 'privacy'
                      ? t('adminContent.privacyDesc')
                      : t('adminContent.termsDesc')}
              </p>
              <p style={{ color: 'var(--text-tertiary)', fontSize: 12, margin: 0 }}>
                {t('adminContent.lastUpdated')}
                {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : '-'}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminSiteContent;
