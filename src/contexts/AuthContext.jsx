import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { fetchCsrfToken } from '../utils/axiosConfig';
import { clearClientData } from '../utils/clearClientData';
import API from '../utils/apiEndpoints';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const getAuthHeaders = useCallback(() => {
    // 认证通过 httpOnly cookie 自动发送，无需手动设置 Authorization header
    return {};
  }, []);

  const storeUserToLocalStorage = (user) => {
    if (!user) return;
    localStorage.setItem('user', JSON.stringify({
      _id: user._id,
      uid: user.uid ?? null,
      accountId: user.accountId,
      username: user.username,
      isEmailVerified: user.isEmailVerified,
      role: user.role || 'user',
      avatar: user.avatar || ''
    }));
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    // AbortController：StrictMode 双挂载或组件卸载时取消未完成请求，避免竞态与卸载后 setState
    const controller = new AbortController();

    const initAuth = async (storedUser) => {
      await fetchCsrfToken();
      if (controller.signal.aborted) return;
      try {
        const res = await axios.get(API.AUTH.ME, { skipRedirect: true, signal: controller.signal, params: { _t: Date.now() } });
        if (controller.signal.aborted) return;
        const freshUser = res.data;
        setUser(freshUser);
        storeUserToLocalStorage(freshUser);
        try {
          await axios.post(API.USER_SESSIONS.CREATE, {
            screenWidth: window.screen.width,
            screenHeight: window.screen.height,
            language: navigator.language
          }, { skipRedirect: true, signal: controller.signal });
        } catch (sessionErr) {
          if (controller.signal.aborted) return;
          console.error('Session creation failed, retrying...', sessionErr?.response?.data || sessionErr?.message);
          try {
            await new Promise(r => setTimeout(r, 1000));
            if (controller.signal.aborted) return;
            await axios.post(API.USER_SESSIONS.CREATE, {
              screenWidth: window.screen.width,
              screenHeight: window.screen.height,
              language: navigator.language
            }, { skipRedirect: true, signal: controller.signal });
          } catch (retryErr) {
            if (controller.signal.aborted) return;
            console.error('Session creation retry failed:', retryErr?.response?.data || retryErr?.message);
          }
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        // 429：请求被限流，会话本身可能完全有效。不能据此清本地登录态——
        // 否则刷新配额被打穿时，有效会话会被"本地登出"（审计 FDT-05）。
        // 继续沿用 localStorage 里的用户快照，等下次请求再校准。
        if (err?.response?.status === 429) {
          try {
            if (storedUser) setUser(JSON.parse(storedUser));
          } catch {
            // 快照损坏就维持未登录，不做额外处理
          }
          return;
        }
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        if (!controller.signal.aborted) setInitializing(false);
      }
    };

    if (userData) {
      try {
        JSON.parse(userData);
        initAuth(userData);
      } catch {
        localStorage.removeItem('user');
        setInitializing(false);
      }
    } else {
      initAuth(null);
    }

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleSessionExpired = (e) => {
      if (e.detail?.type === 'user') {
        setUser(null);
      }
    };
    const handleForceEmailChange = () => {
      setUser(prev => prev ? { ...prev, forceEmailChange: true } : prev);
    };
    // 双 Token 刷新成功后同步 user 状态（角色/邮箱可能在 refresh 响应中变化）
    const handleTokenRefreshed = (e) => {
      if (e.detail?.user) {
        setUser(prev => prev ? { ...prev, ...e.detail.user } : e.detail.user);
      }
    };
    window.addEventListener('auth:session-expired', handleSessionExpired);
    window.addEventListener('auth:force-email-change', handleForceEmailChange);
    window.addEventListener('auth:token-refreshed', handleTokenRefreshed);
    return () => {
      window.removeEventListener('auth:session-expired', handleSessionExpired);
      window.removeEventListener('auth:force-email-change', handleForceEmailChange);
      window.removeEventListener('auth:token-refreshed', handleTokenRefreshed);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    // AbortController：组件卸载或 user 变化时取消未完成请求，避免竞态与卸载后 setState
    const controller = new AbortController();
    const heartbeat = () => {
      if (document.visibilityState === 'hidden') return;
      axios.post(API.USER_SESSIONS.HEARTBEAT, {}, { skipRedirect: true, signal: controller.signal }).catch(() => {});
    };
    const interval = setInterval(heartbeat, 5 * 60 * 1000);
    return () => { controller.abort(); clearInterval(interval); };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      // 切回标签页时同步刷新 user 状态与 CSRF token，
      // 避免长时间挂起后 CSRF cookie 过期导致后续写请求 403
      axios.get(API.AUTH.ME, { skipRedirect: true, signal: controller.signal, params: { _t: Date.now() } }).catch(() => {});
      fetchCsrfToken().catch(() => {});
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => { controller.abort(); document.removeEventListener('visibilitychange', handleVisibilityChange); };
  }, [user]);

  useEffect(() => {
    const handleOnline = async () => {
      const { processOfflineQueue } = await import('../utils/offlineQueue');
      await processOfflineQueue(axios);
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  const login = useCallback((userData) => {
    setUser(userData);
    // token 通过 httpOnly cookie 自动管理，不再存储到 localStorage
    storeUserToLocalStorage(userData);
  }, []);

  const logout = useCallback(async () => {
    try {
      await axios.post(API.AUTH.LOGOUT);
    } catch {}
    setUser(null);
    await clearClientData();
  }, []);

  const updateUser = useCallback((updatedData) => {
    setUser(prev => {
      const newUser = typeof updatedData === 'function' ? updatedData(prev) : updatedData;
      if (newUser) {
        storeUserToLocalStorage(newUser);
      }
      return newUser;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, initializing, getAuthHeaders, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内使用');
  }
  return context;
};
