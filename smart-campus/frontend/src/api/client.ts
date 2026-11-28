import axios from 'axios';

const requested = new URLSearchParams(location.search).get('institute')?.trim().toUpperCase();
if (requested) sessionStorage.setItem('campus.institute', requested);
export const campusCode = sessionStorage.getItem('campus.institute') || 'DEFAULT';
const prefix = 'campus.' + campusCode + '.';
export function switchCampus(code: string, path = location.pathname) {
  const url = new URL(path, location.origin);
  url.searchParams.set('institute', code.trim().toUpperCase());
  location.assign(url.toString());
}
export const tokens = {
  access: () => sessionStorage.getItem(prefix + 'access'),
  refresh: () => sessionStorage.getItem(prefix + 'refresh'),
  set: (access: string, refresh?: string) => {
    sessionStorage.setItem(prefix + 'access', access);
    if (refresh) sessionStorage.setItem(prefix + 'refresh', refresh);
  },
  clear: () => {
    sessionStorage.removeItem(prefix + 'access');
    sessionStorage.removeItem(prefix + 'refresh');
  },
};
export function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (!error.response || ([500, 502, 503, 504].includes(error.response.status) && !error.response.data?.error))
      return 'Cannot reach the campus API. Check that the backend is running and retry.';
    return String(error.response.data?.error || error.message);
  }
  return error instanceof Error ? error.message : 'The request could not be completed';
}
export function sessionRejected(error: unknown) {
  return axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0);
}
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'x-institute-code': campusCode },
});
apiClient.interceptors.request.use((config) => {
  const token = tokens.access();
  if (token && !config.headers['x-master-passcode']) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
let refreshing: Promise<string> | undefined;
apiClient.interceptors.response.use(
  (r) => r,
  async (error) => {
    const request = error.config;
    if (
      !request ||
      request._retry ||
      error.response?.status !== 401 ||
      !tokens.refresh() ||
      !request.headers.Authorization ||
      ['/auth/login', '/auth/register', '/auth/refresh'].includes(request.url)
    )
      throw error;
    request._retry = true;
    refreshing ??= axios
      .post(apiClient.defaults.baseURL + '/auth/refresh', { refreshToken: tokens.refresh() })
      .then((r) => {
        tokens.set(r.data.accessToken);
        return String(r.data.accessToken);
      })
      .finally(() => {
        refreshing = undefined;
      });
    try {
      request.headers.Authorization = 'Bearer ' + (await refreshing);
    } catch (e) {
      if (sessionRejected(e)) {
        tokens.clear();
        window.dispatchEvent(new Event('campus-logout'));
      }
      throw e;
    }
    return apiClient(request);
  },
);
