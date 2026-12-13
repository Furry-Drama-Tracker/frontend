import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { useAuth } from '../contexts/AuthContext';
import PasswordToggle from './PasswordToggle';
import CaptchaWidget from './CaptchaWidget';
import API from '../utils/apiEndpoints';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { formatApiError } from '../utils/errorMeta';

const ChangeEmail = ({ user }) => {
  const { t } = useI18n();
  const { getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [twoFAToken, setTwoFAToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  // altcha PoW：后端 RequestEmailChange 强制校验，页面必须真的把 payload 带上
  // （FDT-04：此前只提交 password/newEmail，被服务端一律 400）。
  const [altchaPayload, setAltchaPayload] = useState(null);

  // 2FA 账户改绑邮箱需第二因素复核（backend ADR-029 / X-a677b815ac）：
  // 会话+密码攻击者原本可直接夺走邮箱恢复通道。令牌经 x-2fa-token 头传递，
  // TOTP 或备份码均可。user.twoFactorEnabled 来自 /me（权威源）。
  const needs2FA = Boolean(user?.twoFactorEnabled);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!password || !newEmail) {
      setError(t('common.requiredFields'));
      return;
    }
    if (needs2FA && !twoFAToken.trim()) {
      setError(t('twoFactor.enterCode'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      setError(t('auth.invalidEmail'));
      return;
    }

    // 没解出验证结果就地提示，不要白发一次注定 400 的请求；
    // 已填的密码和新邮箱保留，用户补完验证码后可直接重提。
    if (!altchaPayload) {
      setError(t('auth.captchaRequired'));
      return;
    }

    setLoading(true);
    try {
      const headers = {
        ...getAuthHeaders(),
        ...(needs2FA && twoFAToken.trim() ? { 'x-2fa-token': twoFAToken.trim() } : {}),
      };
      const res = await axios.post(API.AUTH.REQUEST_EMAIL_CHANGE, {
        password,
        newEmail,
        altcha: altchaPayload
      }, { headers });
      setSuccess(res.data.message);
    } catch (err) {
      setError(formatApiError(err, t('common.operationFailed')));
    }
    setLoading(false);
  };

  return (
    <div className="auth-form" style={{maxWidth: '480px', margin: '0 auto'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px'}}>
        <button
          onClick={() => navigate('/account-security')}
          style={{
            background: 'var(--hover-bg)', border: '1px solid var(--border)',
            borderRadius: '8px', padding: '6px 10px', cursor: 'pointer',
            color: 'var(--foreground)', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '4px'
          }}
        >
          <FontAwesomeIcon icon={faArrowLeft} style={{ fontSize: 16 }} aria-hidden="true" />
          {t('common.back')}
        </button>
        <h2 style={{margin: 0}}>{t('auth.changeEmail')}</h2>
      </div>
      {user?.email && (
        <p style={{color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '16px'}}>
          {t('profile.currentEmail')}：{user.email}
        </p>
      )}
      {error && <div className="error-message">{error}</div>}
      {success ? (
        <div className="success-message" style={{padding: '10px', background: 'var(--success-bg-strong)', border: '1px solid var(--success-border)', borderRadius: '6px', color: 'var(--success-text)'}}>
          <div style={{textAlign: 'center', padding: '8px 0'}}>
            <div style={{fontSize: '32px', marginBottom: '8px'}}><FontAwesomeIcon icon={faEnvelope} aria-hidden="true" /></div>
            <p>{success}</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t('auth.currentPassword')}</label>
            <PasswordToggle
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              show={showPassword}
              onToggle={() => setShowPassword(!showPassword)}
              placeholder={t('auth.enterCurrentPassword')}
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label>{t('auth.newEmail')}</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder={t('auth.enterNewEmail')}
              required
            />
          </div>
          <div className="form-group">
            <CaptchaWidget onPayload={setAltchaPayload} />
          </div>
          {needs2FA && (
            <div className="form-group">
              <label>{t('twoFactor.stepUpLabel')}</label>
              <input
                value={twoFAToken}
                onChange={(e) => setTwoFAToken(e.target.value)}
                placeholder={t('twoFactor.enterCode')}
                inputMode="text"
                autoComplete="one-time-code"
                required
              />
            </div>
          )}
          <div className="form-group" style={{display: 'flex', gap: '10px'}}>
            <button type="submit" disabled={loading || !password || !newEmail}>
              {loading ? t('common.sending') : t('auth.sendVerificationEmail')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ChangeEmail;
