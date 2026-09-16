import { create } from 'zustand';

const useAuthStore = create((set) => ({
  // Agar pehle se login hai (page refresh ke baad bhi), localStorage se load karo
  user: JSON.parse(localStorage.getItem('user')) || null,
  accessToken: localStorage.getItem('accessToken') || null,
  isAuthenticated: !!localStorage.getItem('accessToken'),

  // Impersonation state — jab Super Admin kisi Organization ke andar "ghusa" ho
  isImpersonating: localStorage.getItem('isImpersonating') === 'true',

  // Login/Register success hone pe ye call hoga
  loginSuccess: (authResponse) => {
    const { accessToken, refreshToken, ...userData } = authResponse;

    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));

    set({
      user: userData,
      accessToken: accessToken,
      isAuthenticated: true,
    });
  },

  // Super Admin ke "Access" button dabane pe call hoga.
  // Apna asal (Super Admin) session ek alag jagah backup kar deta hai,
  // phir current session ko naye (impersonated) token/user se replace kar deta hai.
  startImpersonation: (accessToken, userData) => {
    const currentToken = localStorage.getItem('accessToken');
    const currentUser = localStorage.getItem('user');

    // Sirf pehli baar backup lo — agar already impersonating hain to purana
    // (asal Super Admin) backup overwrite mat karo
    if (!localStorage.getItem('isImpersonating')) {
      localStorage.setItem('impersonatorToken', currentToken);
      localStorage.setItem('impersonatorUser', currentUser);
    }

    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('isImpersonating', 'true');

    set({
      user: userData,
      accessToken: accessToken,
      isAuthenticated: true,
      isImpersonating: true,
    });
  },

  // "Exit Impersonation" button — asal Super Admin session wapis le aata hai
  exitImpersonation: () => {
    const originalToken = localStorage.getItem('impersonatorToken');
    const originalUser = localStorage.getItem('impersonatorUser');

    if (!originalToken) return; // safety — backup na mile to kuch na karo

    localStorage.setItem('accessToken', originalToken);
    localStorage.setItem('user', originalUser);
    localStorage.removeItem('impersonatorToken');
    localStorage.removeItem('impersonatorUser');
    localStorage.removeItem('isImpersonating');

    set({
      user: JSON.parse(originalUser),
      accessToken: originalToken,
      isAuthenticated: true,
      isImpersonating: false,
    });
  },

  // Logout
  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');

    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });
  },
}));

export default useAuthStore;