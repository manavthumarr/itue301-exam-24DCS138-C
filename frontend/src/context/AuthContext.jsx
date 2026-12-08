import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

function getInitialAuth() {
  try {
    const token = localStorage.getItem('swiftparcel_token');
    const rawCustomer = localStorage.getItem('swiftparcel_customer');
    const customer = rawCustomer ? JSON.parse(rawCustomer) : null;
    if (token && customer) {
      return { token, customer, role: customer.role || null };
    }
  } catch {
    // Ignore malformed localStorage data
  }
  return { token: null, customer: null, role: null };
}

export function AuthProvider({ children }) {
  const initial = getInitialAuth();
  const [customer, setCustomer] = useState(initial.customer);
  const [token, setToken] = useState(initial.token);
  const [role, setRole] = useState(initial.role);

  const login = (customerData, authToken) => {
    setCustomer(customerData);
    setToken(authToken);
    setRole(customerData?.role || null);
    localStorage.setItem('swiftparcel_token', authToken);
    localStorage.setItem('swiftparcel_customer', JSON.stringify(customerData));
  };

  const logout = () => {
    setCustomer(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('swiftparcel_token');
    localStorage.removeItem('swiftparcel_customer');
  };

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
