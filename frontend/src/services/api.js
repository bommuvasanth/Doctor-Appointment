// Centralized native Fetch API wrapper used by all frontend services.
// Base URL is loaded from the root .env file (VITE_API_BASE_URL).
const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

// Holds default headers (such as Authorization: Bearer <token>) set by AuthContext.
const defaults = {
  baseURL: BASE_URL,
  headers: {
    common: {},
  },
};

function buildUrl(path, params) {
  const url = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (!params) return url;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `${url}?${qs}` : url;
}

// Core HTTP helper supporting JSON, FormData uploads, query params, and blob downloads.
async function request(method, path, body, config = {}) {
  const { headers = {}, params, responseType } = config;
  const isFormData = body instanceof FormData;

  const finalHeaders = {
    ...defaults.headers.common,
    ...headers,
  };

  if (isFormData) {
    // Let the browser set the multipart boundary automatically
    delete finalHeaders['Content-Type'];
    delete finalHeaders['content-type'];
  } else if (body !== undefined && !finalHeaders['Content-Type'] && !finalHeaders['content-type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const response = await fetch(buildUrl(path, params), {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  let data;
  if (responseType === 'blob') {
    data = await response.blob();
  } else {
    const contentType = response.headers.get('content-type') || '';
    data = contentType.includes('application/json')
      ? await response.json()
      : await response.text();
  }

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && (data.error || data.message)) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.response = { status: response.status, data };
    throw error;
  }

  return { data, status: response.status, headers: response.headers };
}

const api = {
  defaults,
  get: (path, config) => request('GET', path, undefined, config),
  post: (path, body, config) => request('POST', path, body, config),
  put: (path, body, config) => request('PUT', path, body, config),
  patch: (path, body, config) => request('PATCH', path, body, config),
  delete: (path, config) => request('DELETE', path, undefined, config),
};

export default api;
