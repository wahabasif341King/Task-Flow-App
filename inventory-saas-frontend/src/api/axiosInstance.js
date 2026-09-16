import axios from 'axios';

const API_BASE_URL = 'http://localhost:5099/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Har request ke sath automatically token attach karo (agar login hai)
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Agar token expire/invalid ho jaye (401), automatically logout kar ke
// login page pe bhej do — taake user ko har jagah "Failed to load" na dikhe
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');

      // Agar already login page pe nahi hain, tabhi redirect karo
      // (taake login form khud submit hone pe infinite loop na bane)
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;