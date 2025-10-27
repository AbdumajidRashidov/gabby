import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type UserRole = 'super_admin' | 'shop_owner';

export interface User {
  role: UserRole;
  apiKey?: string;
  shopId?: string;
  isSuperAdmin?: boolean;
  isShopOwner?: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (apiKey: string, role: UserRole, shopId?: string) => void;
  logout: () => void;
  isSuperAdmin: boolean;
  isShopOwner: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        // Failed to parse stored user data, clear invalid data
        localStorage.removeItem('user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = (apiKey: string, role: UserRole, shopId?: string) => {
    const newUser: User = {
      role,
      apiKey,
      shopId,
      isSuperAdmin: role === 'super_admin',
      isShopOwner: role === 'shop_owner',
    };
    setUser(newUser);
    localStorage.setItem('user', JSON.stringify(newUser));
    // Keep old apiKey storage for backward compatibility with API client
    localStorage.setItem('apiKey', apiKey);
    if (shopId) {
      localStorage.setItem('shopId', shopId);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('apiKey');
    localStorage.removeItem('shopId');
  };

  const isSuperAdmin = user?.role === 'super_admin';
  const isShopOwner = user?.role === 'shop_owner';
  const isAuthenticated = user !== null;

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isSuperAdmin,
        isShopOwner,
        isAuthenticated,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
