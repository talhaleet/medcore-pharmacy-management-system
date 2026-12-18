const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const CACHE_TTL = 5_000;
const responseCache = new Map();
const inFlightRequests = new Map();

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const token = localStorage.getItem('medcore_token');
  const cacheKey = `${token || 'anonymous'}:${path}`;

  if (method === 'GET') {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.data;
    if (inFlightRequests.has(cacheKey)) return inFlightRequests.get(cacheKey);
  }

  const request = (async () => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || data.message || 'Request failed');
    }

    if (method === 'GET') {
      responseCache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL });
    } else {
      responseCache.clear();
    }

    return data;
  })();

  if (method !== 'GET') return request;

  inFlightRequests.set(cacheKey, request);
  try {
    return await request;
  } finally {
    if (inFlightRequests.get(cacheKey) === request) inFlightRequests.delete(cacheKey);
  }
}
