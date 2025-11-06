import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { useNavigate } from "react-router-dom";

interface AuthContextType {
  accountId: string | null;
  isAuthenticated: boolean;
  login: (accountId: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [accountId, setAccountId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    const storedAccountId = localStorage.getItem("accountId");
    if (storedAccountId) {
      setAccountId(storedAccountId);
    }
  }, []);

  const login = (id: string) => {
    localStorage.setItem("accountId", id);
    setAccountId(id);
  };

  const logout = () => {
    localStorage.removeItem("accountId");
    setAccountId(null);
    navigate("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        accountId,
        isAuthenticated: !!accountId,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
