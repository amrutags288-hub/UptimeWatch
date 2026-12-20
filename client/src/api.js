import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('uw_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired token anywhere except the login/register calls sends the user back to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.startsWith('/auth/login') || err.config?.url?.startsWith('/auth/register');
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem('uw_token');
      window.location.assign('/login');
    }
    return Promise.reject(err);
  }
);

// First field-level validation message if there is one, else the general message
export const errorMessage = (err) =>
  err.response?.data?.details?.[0]?.message || err.response?.data?.message || 'Could not reach the server. Check your connection and try again.';

export default api;
