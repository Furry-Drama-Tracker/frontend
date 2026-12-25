import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Alert, Button, Checkbox } from '@arco-design/web-react';
import { useI18n } from '../contexts/I18nContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxArchive, faDownload, faFloppyDisk, faFolderOpen } from '@fortawesome/free-solid-svg-icons';
import { describeApiError, formatApiError, formatErrorMessage } from '../utils/errorMeta';
import { exportBackup, importBackup } from '../features/backup/api';

const AdminBackup = () => {
  const { admin } = useOutletContext();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState('');
  const [overwrite, setOverwrite] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    if (admin && admin.role !== 'superadmin') navigate('/admin-ng/dashboard', { replace: true });
  }, [admin, navigate]);

  if (!admin) return null;

  const handleExport = async () => {
    setExporting(true);
    setMessage('');
    try {
      const blob = await exportBackup();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      setMessage(t('adminBackup.exportSuccess'));
    } catch (e) {
      setMessage(formatApiError(e, t('adminBackup.exportFailed')));
    }
    setExporting(false);
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    setMessage('');
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const res = await importBackup({ data, overwrite });
      setMessage(t('adminBackup.importSuccess') + JSON.stringify(res.results));
    } catch (e) {
      // JSON.parse 客户端异常无信封（fallback 取 e.message）；"恢复失败："上下文折进提示文案，
      // 整体保持统一格式：码: 恢复失败：详情 (参考号)。
      const { message, code, ref } = describeApiError(e, e.message || '');
      setMessage(formatErrorMessage(code, ref, `${t('adminBackup.importFailed')}${message}`));
    }
    setImporting(false);
    e.target.value = '';
  };

  return (
    <div className="admin-panel">
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">{t('adminBackup.title')}</h1>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        <div style={{ background: 'var(--card)', borderRadius: '12px', padding: '24px', border: '1px solid var(--border)' }}>
          <h3 style={{ margin: '0 0 12px 0', color: 'var(--foreground)', fontSize: '16px' }}><FontAwesomeIcon icon={faBoxArchive} aria-hidden="true" /> {t('adminBackup.exportTitle')}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.6, margin: '0 0 16px 0' }}>{t('adminBackup.exportDesc')}</p>
          <Button type="primary" onClick={handleExport} loading={exporting} disabled={exporting}>
            {exporting ? t('adminBackup.exporting') : <><FontAwesomeIcon icon={faFloppyDisk} aria-hidden="true" /> {t('adminBackup.exportData')}</>}
          </Button>
        </div>

        <div style={{ background: 'var(--card)', borderRadius: '12px', padding: '24px', border: '1px solid var(--border)' }}>
          <h3 style={{ margin: '0 0 12px 0', color: 'var(--foreground)', fontSize: '16px' }}><FontAwesomeIcon icon={faDownload} aria-hidden="true" /> {t('adminBackup.importTitle')}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.6, margin: '0 0 12px 0' }}>{t('adminBackup.importDesc')}</p>
          <div style={{ marginBottom: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <Checkbox checked={overwrite} onChange={(checked) => setOverwrite(checked)} disabled={importing}>
              {t('adminBackup.overwriteData')}
            </Checkbox>
          </div>
          <Button onClick={() => fileInputRef.current?.click()} loading={importing} disabled={importing}>
            {importing ? t('adminBackup.importing') : <><FontAwesomeIcon icon={faFolderOpen} aria-hidden="true" /> {t('adminBackup.selectBackupFile')}</>}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            disabled={importing}
            style={{ display: 'none' }}
          />
        </div>
      </div>

      {message && (
        <Alert
          type={message.includes(t('adminBackup.successKeyword')) ? 'success' : 'error'}
          content={message}
          style={{ marginTop: '16px' }}
        />
      )}
    </div>
  );
};

export default AdminBackup;
