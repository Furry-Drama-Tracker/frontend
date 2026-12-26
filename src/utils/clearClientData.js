export const clearClientData = async () => {
  try {
    localStorage.removeItem('user');
    localStorage.removeItem('offline_queue');
  } catch {
    // localStorage 不可用时忽略
  }
  if (typeof caches !== 'undefined') {
    try {
      const keys = await caches.keys();
      // 保留 Workbox 的静态资源预缓存（公开构建产物，不含用户数据）。
      // 若在这里删掉，已激活的 Service Worker 会在刷新时失去离线壳，
      // 只能回退网络重新获取入口（旧配置下这个回退还会因 ESA 对
      // index.html 的 307 重定向而让导航报 ERR_FAILED）。
      await Promise.all(
        keys
          .filter((key) => !key.startsWith('workbox-precache-'))
          .map((key) => caches.delete(key)),
      );
    } catch {
      // Cache Storage 不可用时忽略
    }
  }
};

export default clearClientData;
