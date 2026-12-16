import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('medcore_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [posCart, setPosCart] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('medcore_token');
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest('/api/auth/me')
      .then((u) => {
        setUser(u);
        localStorage.setItem('medcore_user', JSON.stringify(u));
      })
      .catch(() => {
        localStorage.removeItem('medcore_token');
        localStorage.removeItem('medcore_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('medcore_token', res.access_token);
    localStorage.setItem('medcore_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  };

  const signup = async (payload) => {
    const res = await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('medcore_token', res.access_token);
    localStorage.setItem('medcore_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('medcore_token');
    localStorage.removeItem('medcore_user');
    setUser(null);
    setPosCart([]);
  };

  const addToPosCart = (med) => {
    setPosCart((prev) => {
      const existing = prev.find((i) => i.medicine_id === med.id);
      if (existing) {
        return prev.map((i) =>
          i.medicine_id === med.id
            ? { ...i, quantity: Math.min(i.quantity + 1, med.total_valid_qty) }
            : i
        );
      }
      return [
        ...prev,
        {
          medicine_id: med.id,
          name: med.name,
          unit_price: med.selling_price,
          max_qty: med.total_valid_qty,
          quantity: 1,
        },
      ];
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, posCart, setPosCart, addToPosCart }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
