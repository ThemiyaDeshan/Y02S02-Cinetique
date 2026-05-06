import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { createContext, useEffect, useState } from 'react';
import { API_URL } from '../constants/config.js';

const BASE_URL = 'https://wmt-app-backend.genceed.com';
const API_BASE = `${BASE_URL}/api`;

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          AsyncStorage.getItem('token'),
          AsyncStorage.getItem('user'),
        ]);

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          axios.defaults.headers.common['x-auth-token'] = storedToken;
          console.log('✅ Session restored');
        }
      } catch (error) {
        console.error('❌ Error restoring session:', error);
        await AsyncStorage.multiRemove(['token', 'user']);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401 && token) {
          console.warn('🔐 Token invalid or expired — logging out');
          await _clearSession();
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, [token]);

  const _persistSession = async (tok, userData) => {
    await Promise.all([
      AsyncStorage.setItem('token', tok),
      AsyncStorage.setItem('user', JSON.stringify(userData)),
    ]);
    axios.defaults.headers.common['x-auth-token'] = tok;
    setToken(tok);
    setUser(userData);
  };

  const _clearSession = async () => {
    await AsyncStorage.multiRemove(['token', 'user']);
    delete axios.defaults.headers.common['x-auth-token'];
    setToken(null);
    setUser(null);
  };

  const login = async (email, password) => {
    const res = await axios.post(`${API_BASE}/auth/login`, { email, password });
    await _persistSession(res.data.token, res.data.user);
    return res.data.user.role;
  };

  const register = async (name, email, password) => {
    const res = await axios.post(`${API_BASE}/auth/register`, {
      name,
      email,
      password,
    });
    return res.data;
  };

  const logout = async () => {
    await _clearSession();
    console.log('✅ Logged out');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        loading,
        apiBase: API_BASE,
        baseUrl: BASE_URL,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};