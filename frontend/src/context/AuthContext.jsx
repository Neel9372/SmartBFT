import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('smartbft_user');
    return saved ? JSON.parse(saved) : {
      id: 'user-alice',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: 'CUSTOMER',
      accountId: 'ACC1001',
    };
  });

  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      setUser(res.data.user);
      localStorage.setItem('smartbft_user', JSON.stringify(res.data.user));
      localStorage.setItem('smartbft_token', res.data.token);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.error || err.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, accountId) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { name, email, password, accountId });
      setUser(res.data.user);
      localStorage.setItem('smartbft_user', JSON.stringify(res.data.user));
      localStorage.setItem('smartbft_token', res.data.token);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.error || err.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('smartbft_user');
    localStorage.removeItem('smartbft_token');
  };

  const switchUser = (selectedUser) => {
    setUser(selectedUser);
    localStorage.setItem('smartbft_user', JSON.stringify(selectedUser));
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, switchUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
