import adminApi from './adminApi';
import { API_BASE_URL } from './apiBase';

// Refine data provider for the admin console.
// Keeps all HTTP traffic on the shared axios instance (cookies + CSRF interceptor).
const RESOURCES = {
  'admin-users': {
    list: '/api/admin/users',
    create: '/api/admin/register',
    update: (id) => `/api/admin/role/${id}`,
    deleteOne: (id) => `/api/admin/users/${id}`,
    listKey: 'list',
    clientSide: true,
    fetchAll: true,
  },
  'friend-links': {
    list: '/api/friend-links/all',
    create: '/api/friend-links',
    update: (id) => `/api/friend-links/${id}`,
    deleteOne: (id) => `/api/friend-links/${id}`,
    clientSide: true,
  },
  'episode-trash': {
    list: '/api/episode-trash',
    deleteOne: (id) => `/api/episode-trash/${id}`,
    listKey: 'list',
    serverPagination: true,
  },
  episodes: {
    list: '/api/episodes',
    create: '/api/episodes',
    update: (id) => `/api/episodes/${id}`,
    deleteOne: (id) => `/api/episodes/${id}`,
    listKey: 'episodes',
    serverPagination: true,
  },
  'my-episodes': {
    list: '/api/creator/my-episodes',
    listKey: 'list',
    clientSide: true,
    fetchAll: true,
  },
  'review-single-links': {
    list: '/api/review/single-links',
    listKey: 'list',
    serverPagination: true,
  },
  'review-pending': {
    list: '/api/review/pending',
    listKey: 'list',
    serverPagination: true,
  },
  'review-all': {
    list: '/api/review/all',
    listKey: 'list',
    serverPagination: true,
  },
  // 供下拉选择器等需要全量数据的场景（后端 review/all 默认 limit 20、上限 100，
  // fetchAll 循环按 totalPages 拉满）
  'review-all-full': {
    list: '/api/review/all',
    listKey: 'list',
    fetchAll: true,
  },
  creators: {
    list: '/api/admin/creators',
    clientSide: true,
  },
  categories: {
    list: '/api/categories',
    create: '/api/categories',
    update: (id) => `/api/categories/${id}`,
    deleteOne: (id) => `/api/categories/${id}`,
    clientSide: true,
  },
  banners: {
    list: '/api/banners/all',
    create: '/api/banners',
    update: (id) => `/api/banners/${id}`,
    deleteOne: (id) => `/api/banners/${id}`,
    clientSide: true,
  },
  announcements: {
    list: '/api/announcements',
    create: '/api/announcements',
    update: (id) => `/api/announcements/${id}`,
    deleteOne: (id) => `/api/announcements/${id}`,
    clientSide: true,
  },
  reports: {
    list: '/api/reports/list',
    listKey: 'reports',
    serverPagination: true,
  },
  'audit-logs': {
    list: '/api/audit-logs',
    listKey: 'logs',
    serverPagination: true,
  },
  feedback: {
    list: '/api/feedback',
    listKey: 'list',
    update: (id) => `/api/feedback/${id}`,
    serverPagination: true,
  },
  sessions: {
    list: '/api/user-sessions/all',
    clientSide: true,
  },
  'creator-profiles-admin': {
    list: '/api/admin/creator-profiles',
    update: (id) => `/api/admin/creator-profiles/${id}`,
    clientSide: true,
  },
  themes: {
    list: '/api/themes/all',
    create: '/api/themes',
    update: (id) => `/api/themes/${id}`,
    deleteOne: (id) => `/api/themes/${id}`,
    clientSide: true,
  },
  'site-content': {
    list: '/api/site-content',
    update: (id) => `/api/site-content/${id}`,
    clientSide: true,
  },
};

const SORTER_PARAMS = {
  'admin-users': { createdAt: { sort: 'createdAt', order: 'desc' } },
  episodes: {
    updatedAt: { sort: 'latest', order: 'desc' },
    createdAt: { sort: 'latest', order: 'desc' },
    views: { sort: 'views', order: 'desc' },
    premiereDate: { sort: 'premiere', order: 'desc' },
    averageRating: { sort: 'rating', order: 'desc' },
  },
};

const getConfig = (resource) => RESOURCES[resource] || { list: `/api/${resource}` };

const getRecordValue = (record, field) => {
  if (!record || !field) return undefined;
  return field.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), record);
};

const toComparable = (value) => {
  if (value == null) return '';
  if (Array.isArray(value)) return value.join(',');
  return String(value);
};

const matchesFilter = (record, filter) => {
  if (!filter || !filter.field) return true;
  const recordValue = getRecordValue(record, filter.field);
  const filterValue = filter.value;

  switch (filter.operator) {
    case 'eq':
      return recordValue === filterValue;
    case 'ne':
      return recordValue !== filterValue;
    case 'in':
      return Array.isArray(filterValue) && filterValue.includes(recordValue);
    case 'nin':
      return Array.isArray(filterValue) && !filterValue.includes(recordValue);
    case 'contains':
      return Array.isArray(recordValue)
        ? recordValue.some((item) => toComparable(item).toLowerCase().includes(toComparable(filterValue).toLowerCase()))
        : toComparable(recordValue).toLowerCase().includes(toComparable(filterValue).toLowerCase());
    case 'ncontains':
      return !toComparable(recordValue).toLowerCase().includes(toComparable(filterValue).toLowerCase());
    case 'startswith':
      return toComparable(recordValue).toLowerCase().startsWith(toComparable(filterValue).toLowerCase());
    case 'endswith':
      return toComparable(recordValue).toLowerCase().endsWith(toComparable(filterValue).toLowerCase());
    case 'gt':
      return recordValue > filterValue;
    case 'gte':
      return recordValue >= filterValue;
    case 'lt':
      return recordValue < filterValue;
    case 'lte':
      return recordValue <= filterValue;
    case 'null':
      return recordValue == null;
    case 'nnull':
      return recordValue != null;
    default:
      return true;
  }
};

const friendLinkStatus = (record) => {
  if (record.status) return record.status;
  return record.isActive ? 'approved' : 'pending';
};

const matchesFriendLinkFilter = (record, filter) => {
  if (filter?.field === 'status') {
    return friendLinkStatus(record) === filter.value;
  }
  return matchesFilter(record, filter);
};

const matchesAdminUserFilter = (record, filter) => {
  if (filter?.field === 'search') {
    const keyword = toComparable(filter.value).toLowerCase();
    if (!keyword) return true;
    return ['accountId', 'username', 'email'].some((field) =>
      toComparable(record[field]).toLowerCase().includes(keyword),
    );
  }
  return matchesFilter(record, filter);
};

const matchesEpisodeFilter = (record, filter) => {
  if (filter?.field === 'search') {
    const keyword = toComparable(filter.value).toLowerCase();
    if (!keyword) return true;
    const titleMatches = toComparable(record.title).toLowerCase().includes(keyword);
    const descriptionMatches = toComparable(record.description).toLowerCase().includes(keyword);
    const categoryMatches = Array.isArray(record.category)
      && record.category.some((category) => toComparable(category).toLowerCase().includes(keyword));
    return titleMatches || descriptionMatches || categoryMatches;
  }
  return matchesFilter(record, filter);
};

const applyClientFilters = (records, filters, resource) => {
  const activeFilters = (filters || []).filter((filter) => filter && filter.field);
  if (activeFilters.length === 0) return records;
  return records.filter((record) =>
    activeFilters.every((filter) => {
      if (resource === 'friend-links') return matchesFriendLinkFilter(record, filter);
      if (resource === 'admin-users') return matchesAdminUserFilter(record, filter);
      if (resource === 'my-episodes') return matchesEpisodeFilter(record, filter);
      return matchesFilter(record, filter);
    }),
  );
};

const applyClientSorters = (records, sorters) => {
  const activeSorters = (sorters || []).filter((sorter) => sorter && sorter.field);
  if (activeSorters.length === 0) return records;
  return [...records].sort((a, b) => {
    for (const sorter of activeSorters) {
      const left = getRecordValue(a, sorter.field);
      const right = getRecordValue(b, sorter.field);
      if (left === right) continue;
      if (left == null) return 1;
      if (right == null) return -1;
      const result = left > right ? 1 : -1;
      return sorter.order === 'asc' ? result : -result;
    }
    return 0;
  });
};

const buildServerParams = ({ pagination, filters, sorters, resource }) => {
  const params = {};
  if (pagination && pagination.mode !== 'off') {
    params.page = pagination.currentPage || 1;
    params.limit = pagination.pageSize || 20;
  }
  (filters || []).forEach((filter) => {
    if (!filter || !filter.field) return;
    if (filter.field === 'search' && filter.value) {
      params.search = filter.value;
    } else if (filter.value !== undefined && filter.value !== '') {
      params[filter.field] = filter.value;
    }
  });
  const sorterMap = SORTER_PARAMS[resource] || {};
  const sorter = (sorters || []).find((item) => sorterMap[item?.field]);
  if (sorter) {
    const mapped = sorterMap[sorter.field];
    params.sort = mapped.sort;
    params.order = sorter.order || mapped.order;
  }
  return params;
};

const extractList = (payload, config) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  if (config.listKey && Array.isArray(payload[config.listKey])) return payload[config.listKey];
  if (Array.isArray(payload.data)) return payload.data;
  return [];
};

const dataProvider = {
  getApiUrl: () => API_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : ''),

  getList: async ({ resource, pagination, filters, sorters }) => {
    const config = getConfig(resource);
    let payload;
    let records;

    if (config.fetchAll) {
      records = [];
      let page = 1;
      let totalPages = 1;
      do {
        const response = await adminApi.get(config.list, { params: { page, limit: 200 } });
        records.push(...extractList(response.data, config));
        totalPages = Number(response.data?.totalPages) || 1;
        page += 1;
      } while (page <= totalPages && page <= 100);
    } else {
      const response = await adminApi.get(config.list, {
        params: config.clientSide ? undefined : buildServerParams({ pagination, filters, sorters, resource }),
      });
      payload = response.data;
      records = extractList(payload, config);
    }

    if (config.clientSide) {
      records = applyClientFilters(records, filters, resource);
      records = applyClientSorters(records, sorters);
    }

    let total = records.length;
    if (!config.clientSide) {
      const serverTotal = Number(payload?.total);
      if (Number.isFinite(serverTotal)) {
        total = serverTotal;
      } else if (payload?.totalPages) {
        total = Number(payload.totalPages) * Number(pagination?.pageSize || 20);
      }
    }

    // 注意：client 模式（pagination.mode === 'client'）下不要在这里切片。
    // refine v5 的 useTable/useList 会对 provider 返回的数据自己做 client 分页
    // （见 @refinedev/core useList 的 memoizedSelect），这里再 slice 一次会导致
    // 「双重分页」：第 1 页恰好正常，第 2 页起永远为空。

    return { data: records, total };
  },

  getOne: async ({ resource, id, meta }) => {
    const config = getConfig(resource);
    const endpoint = meta?.endpoint || (typeof config.getOne === 'function' ? config.getOne(id) : `${config.list}/${id}`);
    const response = await adminApi.get(endpoint);
    return { data: response.data?.data ?? response.data };
  },

  create: async ({ resource, variables, meta }) => {
    const config = getConfig(resource);
    const endpoint = meta?.endpoint || config.create || config.list;
    const response = await adminApi.post(endpoint, variables);
    return { data: response.data?.data ?? response.data };
  },

  update: async ({ resource, id, variables, meta }) => {
    const config = getConfig(resource);
    const endpoint = meta?.endpoint
      || (typeof config.update === 'function' ? config.update(id) : `${config.list}/${id}`);
    const response = await adminApi.put(endpoint, variables);
    return { data: response.data?.data ?? response.data };
  },

  deleteOne: async ({ resource, id, meta }) => {
    const config = getConfig(resource);
    const endpoint = meta?.endpoint
      || (typeof config.deleteOne === 'function' ? config.deleteOne(id) : `${config.list}/${id}`);
    const response = await adminApi.delete(endpoint);
    return { data: response.data?.data ?? response.data };
  },

  custom: async ({ url, method = 'get', payload, query, headers }) => {
    const response = await adminApi.request({
      url,
      method,
      data: payload,
      params: query,
      headers,
    });
    return { data: response.data?.data ?? response.data };
  },
};

export default dataProvider;
