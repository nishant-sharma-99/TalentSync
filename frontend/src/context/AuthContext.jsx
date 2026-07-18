import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

const API_URL = 'http://localhost:8000/api/auth/';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sync token changes to localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem('access_token', token);
    } else {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
  }, [token]);

  const refreshProfile = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`${API_URL}profile/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        // Token expired or invalid
        logout();
      }
    } catch (err) {
      console.error('Failed to load profile', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user profile if token is present on startup
  useEffect(() => {
    refreshProfile();
  }, [token]);

  const login = async (username, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401 || (data.detail && (data.detail.includes('credentials') || data.detail.includes('No active account')))) {
          throw new Error('Invalid credentials.');
        }
        throw new Error(data.detail || 'Login failed. Please check your credentials.');
      }
      // Save tokens
      setToken(data.access);
      localStorage.setItem('refresh_token', data.refresh);
      // Backend custom login returns user profile data in data.user
      setUser(data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      const data = await response.json();
      if (!response.ok) {
        let messages = [];
        if (data.username) {
          const uErr = Array.isArray(data.username) ? data.username[0] : String(data.username);
          if (uErr.includes('already exists') || uErr.includes('unique')) {
            messages.push('Username already exists.');
          } else {
            messages.push(uErr);
          }
        }
        if (data.email) {
          const eErr = Array.isArray(data.email) ? data.email[0] : String(data.email);
          if (eErr.includes('already exists') || eErr.includes('unique')) {
            messages.push('Email already registered.');
          } else {
            messages.push(eErr);
          }
        }
        if (data.password) {
          const pErr = Array.isArray(data.password) ? data.password[0] : String(data.password);
          if (pErr.toLowerCase().includes('min') || pErr.toLowerCase().includes('characters') || pErr.toLowerCase().includes('short')) {
            messages.push('Password must contain at least 8 characters.');
          } else {
            messages.push(pErr);
          }
        }
        if (messages.length === 0) {
          const errKeys = Object.keys(data);
          const errMsg = errKeys.map(key => `${key}: ${data[key]}`).join(' | ');
          messages.push(errMsg || 'Registration failed.');
        }
        throw new Error(messages.join(' '));
      }
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setError(null);
  };

  const updateProfile = async (profileData) => {
    setError(null);
    try {
      const response = await fetch(`${API_URL}profile/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error('Failed to update profile.');
      }
      // Refresh user details
      setUser(data);
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, error, login, register, logout, updateProfile, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
