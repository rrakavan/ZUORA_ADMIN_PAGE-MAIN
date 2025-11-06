import axios from 'axios';
import type { ZuoraAccount, ZuoraSubscription, ZuoraPaymentMethod, ZuoraInvoice } from '../types/zuora';

const API_BASE_URL = '/api';

// Create HTTP client
const httpClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API response interceptor for error handling
httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    
    if (error.response?.status === 404) {
      throw new Error(error.response.data.error || 'Resource not found');
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    } else {
      throw new Error('Network error. Please check your connection.');
    }
  }
);

export class ApiClient {
  // Health check
  async healthCheck(): Promise<{ status: string; zuoraConfigured: boolean }> {
    const response = await httpClient.get('/health');
    return response.data;
  }

  // Get account by account number
  async getAccount(accountNumber: string): Promise<ZuoraAccount> {
    const response = await httpClient.get(`/zuora/accounts/${accountNumber}`);
    return response.data;
  }

  // Get subscriptions for an account
  async getSubscriptions(accountId: string): Promise<ZuoraSubscription[]> {
    const response = await httpClient.get(`/zuora/accounts/${accountId}/subscriptions`);
    return response.data;
  }

  // Get payment methods for an account
  async getPaymentMethods(accountId: string): Promise<ZuoraPaymentMethod[]> {
    const response = await httpClient.get(`/zuora/accounts/${accountId}/payment-methods`);
    return response.data;
  }

  // Get invoices for an account
  async getInvoices(accountId: string): Promise<ZuoraInvoice[]> {
    const response = await httpClient.get(`/zuora/accounts/${accountId}/invoices`);
    return response.data;
  }

  // Get all bootstrap data for an account
  async getBootstrapData(accountNumber: string, subscriptionId?: string): Promise<{
    account: ZuoraAccount;
    subscription?: ZuoraSubscription;
    paymentMethods: ZuoraPaymentMethod[];
    invoices: ZuoraInvoice[];
  }> {
    const params = subscriptionId ? `?subscriptionId=${subscriptionId}` : '';
    const response = await httpClient.get(`/zuora/bootstrap/${accountNumber}${params}`);
    return response.data;
  }
}

// Create singleton instance
export const zuoraApiClient = new ApiClient();
