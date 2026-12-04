import axios from 'axios';
import { clearSessionHint, setSessionHint } from '@/lib/sessionHint';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api',
  withCredentials: true, // Important: Send cookies with every request
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return api(originalRequest);
        }).catch((err) => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call the refresh endpoint (returns { user } so /auth/me doesn't need a second round-trip)
        const refreshResponse = await api.post('/auth/refresh');
        setSessionHint();

        processQueue(null);

        if (originalRequest.url?.includes('/auth/me') && refreshResponse.data?.user) {
          return {
            ...refreshResponse,
            data: { user: refreshResponse.data.user },
          };
        }

        // Retry the original request
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        clearSessionHint();

        // If refresh fails, log the user out
        const { store } = await import('@/store');
        const { clearUser } = await import('@/store/slices/authSlice');
        store.dispatch(clearUser());

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
