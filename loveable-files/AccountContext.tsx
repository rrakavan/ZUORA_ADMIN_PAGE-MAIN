import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { zuoraApiClient } from '../services/apiClient';
import type { AccountState, BootstrapData } from '../types/zuora';

type AccountContextValue = {
  account: AccountState | null;
  setAccount: (a: AccountState) => void;
  bootstrap: BootstrapData | null;
  setBootstrap: (b: BootstrapData | null) => void;
  reset: () => void;
  loadBootstrapData: (accountKey: string, subscriptionId?: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  isDemoMode: boolean;
  setDemoMode: (demo: boolean) => void;
};

const AccountContext = createContext<AccountContextValue | undefined>(undefined);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccountState] = useState<AccountState | null>(null);
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true); // Start in demo mode

  // Hydrate from localStorage on mount
  useEffect(() => {
    const raw = localStorage.getItem("accountState");
    if (raw) {
      try {
        const savedAccount = JSON.parse(raw);
        setAccountState(savedAccount);
      } catch (err) {
        console.error('Failed to parse saved account state:', err);
        localStorage.removeItem("accountState");
      }
    }
  }, []);

  const setAccount = (a: AccountState) => {
    setAccountState(a);
    localStorage.setItem("accountState", JSON.stringify(a));
    setError(null); // Clear any previous errors when setting new account
  };

  const loadBootstrapData = async (accountKey: string, subscriptionId?: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      if (isDemoMode) {
        // Demo mode - create mock data
        console.log('🎭 Running in DEMO MODE with mock data');
        
        const mockData = {
          account: {
            Id: 'demo-account-id',
            Name: `Demo Account (${accountKey})`,
            AccountNumber: accountKey,
            Status: 'Active',
            Currency: 'USD',
            BillToId: 'demo-bill-to',
            SoldToId: 'demo-sold-to',
            CreatedDate: new Date().toISOString(),
            UpdatedDate: new Date().toISOString(),
          },
          subscription: subscriptionId ? {
            Id: 'demo-subscription-id',
            Name: 'Demo Subscription',
            AccountId: 'demo-account-id',
            Status: 'Active',
            TermStartDate: new Date().toISOString(),
            TermEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            AutoRenew: true,
            CreatedDate: new Date().toISOString(),
            UpdatedDate: new Date().toISOString(),
            SubscriptionNumber: subscriptionId,
          } : {
            Id: 'demo-subscription-default',
            Name: 'Default Demo Subscription',
            AccountId: 'demo-account-id',
            Status: 'Active',
            TermStartDate: new Date().toISOString(),
            TermEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            AutoRenew: true,
            CreatedDate: new Date().toISOString(),
            UpdatedDate: new Date().toISOString(),
            SubscriptionNumber: 'SUB-DEMO-001',
          },
          paymentMethods: [
            {
              Id: 'demo-payment-method',
              AccountId: 'demo-account-id',
              Type: 'CreditCard',
              CreditCardType: 'Visa',
              CreditCardMaskNumber: '****-****-****-1234',
              CreditCardExpirationMonth: 12,
              CreditCardExpirationYear: 2025,
              Status: 'Active',
              CreatedDate: new Date().toISOString(),
              UpdatedDate: new Date().toISOString(),
            }
          ],
          invoices: [
            {
              Id: 'demo-invoice-1',
              InvoiceNumber: 'INV-001',
              AccountId: 'demo-account-id',
              Status: 'Posted',
              InvoiceDate: new Date().toISOString(),
              DueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              Amount: 99.99,
              Balance: 0,
              Currency: 'USD',
              CreatedDate: new Date().toISOString(),
              UpdatedDate: new Date().toISOString(),
            },
            {
              Id: 'demo-invoice-2',
              InvoiceNumber: 'INV-002',
              AccountId: 'demo-account-id',
              Status: 'Paid',
              InvoiceDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
              DueDate: new Date().toISOString(),
              Amount: 149.99,
              Balance: 0,
              Currency: 'USD',
              CreatedDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
              UpdatedDate: new Date().toISOString(),
            }
          ]
        };
        
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Update account with demo data
        const currentAccount = account || { name: '', accountKey, email: '' };
        const updatedAccount: AccountState = {
          ...currentAccount,
          accountKey,
          zuoraAccountId: mockData.account.Id,
          subscriptionId: mockData.subscription?.Id || subscriptionId,
        };
        
        setAccount(updatedAccount);
        
        // Set bootstrap data
        setBootstrap({
          account: mockData.account,
          subscription: mockData.subscription,
          paymentMethods: mockData.paymentMethods,
          invoices: mockData.invoices,
        });
        
      } else {
        // Real Zuora mode - use backend API
        console.log('🔗 Connecting to real Zuora API via backend...');
        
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
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load account data';
      setError(errorMessage);
      console.error('Failed to load bootstrap data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const setDemoMode = (demo: boolean) => {
    setIsDemoMode(demo);
    // Clear current data when switching modes
    if (account || bootstrap) {
      setAccountState(null);
      setBootstrap(null);
      setError(null);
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
        error,
        isDemoMode,
        setDemoMode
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
