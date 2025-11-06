import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { zuoraApiClient } from '../services/apiClient';
import type { AccountState, BootstrapData } from '../types/zuora';
import { logger } from '../lib/logger';

type AccountContextValue = {
  account: AccountState | null;
  setAccount: (a: AccountState) => void;
  bootstrap: BootstrapData | null;
  setBootstrap: (b: BootstrapData | null) => void;
  reset: () => void;
  loadBootstrapData: (accountKey: string, subscriptionId?: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
};

const AccountContext = createContext<AccountContextValue | undefined>(undefined);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccountState] = useState<AccountState | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const raw = localStorage.getItem("accountState");
    if (raw) {
      try {
        const savedAccount = JSON.parse(raw);
        setAccountState(savedAccount);
      } catch (err) {
        logger.error('Failed to parse saved account state:', err);
        localStorage.removeItem("accountState");
      }
    }
  }, []);

  // Auto-load bootstrap data when account changes
  useEffect(() => {
    if (account?.accountKey) {
      logger.info('Account changed, loading bootstrap data', { accountKey: account.accountKey });
      loadBootstrapData(account.accountKey, account.subscriptionId);
    }
  }, [account?.accountKey, account?.subscriptionId]);

  const setAccount = (a: AccountState) => {
    setAccountState(a);
    localStorage.setItem("accountState", JSON.stringify(a));
    setError(null); // Clear any previous errors when setting new account
  };

  const loadBootstrapData = async (accountKey: string, subscriptionId?: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Always use real Zuora API - no demo mode
      logger.info('Connecting to real Zuora API via backend');
      
      // First check if backend is available
      try {
        const healthCheck = await zuoraApiClient.healthCheck();
        if (!healthCheck.zuoraConfigured) {
          throw new Error('Zuora is not configured on the backend. Please set up environment variables.');
        }
      } catch (healthError) {
        throw new Error('Backend server is not available. Make sure the server is running on port 4000.');
      }
      
      // Get bootstrap data from backend
      const data = await zuoraApiClient.getBootstrapData(accountKey, subscriptionId);
      
      // Update account with real Zuora data
      const currentAccount = account || { name: '', accountKey, email: '' };
      const updatedAccount: AccountState = {
        ...currentAccount,
        accountKey,
        zuoraAccountId: data.account.Id,
        subscriptionId: data.subscription?.Id || subscriptionId,
      };
      
      setAccount(updatedAccount);
      
      // Set bootstrap data
      setBootstrap({
        account: data.account,
        subscription: data.subscription || null,
        paymentMethods: data.paymentMethods,
        invoices: data.invoices,
      });
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load account data';
      setError(errorMessage);
      logger.error('Failed to load bootstrap data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setAccountState(null);
    setBootstrap(null);
    setError(null);
    localStorage.removeItem("accountState");
  };

  return (
    <AccountContext.Provider 
      value={{ 
        account, 
        setAccount, 
        bootstrap, 
        setBootstrap, 
        reset, 
        loadBootstrapData,
        isLoading,
        error
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used within AccountProvider");
  return ctx;
}
