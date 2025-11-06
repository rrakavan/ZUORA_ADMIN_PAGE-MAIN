import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { 
  ZuoraConfig, 
  ZuoraAuthResponse, 
  ZuoraAccount, 
  ZuoraSubscription, 
  ZuoraPaymentMethod, 
  ZuoraInvoice,
  ZuoraError 
} from '../types/zuora';

export class ZuoraClient {
  private client: AxiosInstance;
  private config: ZuoraConfig;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config: ZuoraConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to handle authentication
    this.client.interceptors.request.use(async (config) => {
      await this.ensureAuthenticated();
      if (this.accessToken) {
        config.headers.Authorization = `Bearer ${this.accessToken}`;
      }
      return config;
    });

    // Add response interceptor to handle errors
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired, clear it and retry
          this.accessToken = null;
          this.tokenExpiry = 0;
        }
        return Promise.reject(error);
      }
    );
  }

  private async authenticate(): Promise<void> {
    try {
      const response: AxiosResponse<ZuoraAuthResponse> = await this.client.post('/oauth/token', {
        grant_type: 'client_credentials',
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000);
    } catch (error) {
      console.error('Zuora authentication failed:', error);
      throw new Error('Failed to authenticate with Zuora');
    }
  }

  private async ensureAuthenticated(): Promise<void> {
    if (!this.accessToken || Date.now() >= this.tokenExpiry) {
      await this.authenticate();
    }
  }

  // Account operations
  async getAccount(accountId: string): Promise<ZuoraAccount> {
    const response = await this.client.get(`/v1/accounts/${accountId}`);
    return response.data;
  }

  async getAccountByNumber(accountNumber: string): Promise<ZuoraAccount> {
    const response = await this.client.get(`/v1/accounts`, {
      params: {
        q: `AccountNumber='${accountNumber}'`,
      },
    });
    
    if (response.data.records && response.data.records.length > 0) {
      return response.data.records[0];
    }
    
    throw new Error(`Account with number ${accountNumber} not found`);
  }

  // Subscription operations
  async getSubscriptions(accountId: string): Promise<ZuoraSubscription[]> {
    const response = await this.client.get(`/v1/subscriptions`, {
      params: {
        q: `AccountId='${accountId}'`,
      },
    });
    
    return response.data.records || [];
  }

  async getSubscription(subscriptionId: string): Promise<ZuoraSubscription> {
    const response = await this.client.get(`/v1/subscriptions/${subscriptionId}`);
    return response.data;
  }

  async getSubscriptionByNumber(subscriptionNumber: string): Promise<ZuoraSubscription> {
    const response = await this.client.get(`/v1/subscriptions`, {
      params: {
        q: `SubscriptionNumber='${subscriptionNumber}'`,
      },
    });
    
    if (response.data.records && response.data.records.length > 0) {
      return response.data.records[0];
    }
    
    throw new Error(`Subscription with number ${subscriptionNumber} not found`);
  }

  // Payment method operations
  async getPaymentMethods(accountId: string): Promise<ZuoraPaymentMethod[]> {
    const response = await this.client.get(`/v1/payment-methods`, {
      params: {
        q: `AccountId='${accountId}'`,
      },
    });
    
    return response.data.records || [];
  }

  async getPaymentMethod(paymentMethodId: string): Promise<ZuoraPaymentMethod> {
    const response = await this.client.get(`/v1/payment-methods/${paymentMethodId}`);
    return response.data;
  }

  // Invoice operations
  async getInvoices(accountId: string): Promise<ZuoraInvoice[]> {
    const response = await this.client.get(`/v1/invoices`, {
      params: {
        q: `AccountId='${accountId}'`,
      },
    });
    
    return response.data.records || [];
  }

  async getInvoice(invoiceId: string): Promise<ZuoraInvoice> {
    const response = await this.client.get(`/v1/invoices/${invoiceId}`);
    return response.data;
  }

  // Bootstrap data - gets all account-related data in one call
  async getBootstrapData(accountKey: string, subscriptionId?: string): Promise<{
    account: ZuoraAccount;
    subscription?: ZuoraSubscription;
    paymentMethods: ZuoraPaymentMethod[];
    invoices: ZuoraInvoice[];
  }> {
    try {
      // Get account by account number
      const account = await this.getAccountByNumber(accountKey);
      
      // Get all data in parallel
      const [subscriptions, paymentMethods, invoices] = await Promise.all([
        this.getSubscriptions(account.Id),
        this.getPaymentMethods(account.Id),
        this.getInvoices(account.Id),
      ]);

      // Find specific subscription if provided
      let subscription: ZuoraSubscription | undefined;
      if (subscriptionId) {
        subscription = subscriptions.find(sub => 
          sub.Id === subscriptionId || sub.SubscriptionNumber === subscriptionId
        );
      } else if (subscriptions.length > 0) {
        // Use the first active subscription if no specific ID provided
        subscription = subscriptions.find(sub => sub.Status === 'Active') || subscriptions[0];
      }

      return {
        account,
        subscription,
        paymentMethods,
        invoices,
      };
    } catch (error) {
      console.error('Failed to get bootstrap data:', error);
      throw new Error(`Failed to load account data for ${accountKey}`);
    }
  }
}

// Create a singleton instance
let zuoraClient: ZuoraClient | null = null;

export const initializeZuoraClient = (config: ZuoraConfig): ZuoraClient => {
  zuoraClient = new ZuoraClient(config);
  return zuoraClient;
};

export const getZuoraClient = (): ZuoraClient => {
  if (!zuoraClient) {
    throw new Error('Zuora client not initialized. Call initializeZuoraClient first.');
  }
  return zuoraClient;
};
