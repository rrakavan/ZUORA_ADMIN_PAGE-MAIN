import axios from 'axios';
import type { ZuoraAccount, ZuoraSubscription, ZuoraPaymentMethod, ZuoraInvoice, PauseSubscriptionRequest, ResumeSubscriptionRequest, CancelSubscriptionRequest } from '../types/zuora';
import { logger } from '../lib/logger';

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
  (response) => {
    logger.apiResponse(response.config.method?.toUpperCase() || 'UNKNOWN', response.config.url || '', response.status);
    return response;
  },
  (error) => {
    logger.apiResponse(
      error.config?.method?.toUpperCase() || 'UNKNOWN', 
      error.config?.url || '', 
      error.response?.status || 0, 
      error.response?.data
    );
    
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

  // Create payment method
  async createPaymentMethod(paymentMethodData: any): Promise<any> {
    const response = await httpClient.post('/zuora/payment-methods', paymentMethodData);
    return response.data;
  }

  // Pause subscription
  async pauseSubscription(subscriptionId: string, pauseData: PauseSubscriptionRequest): Promise<any> {
    const response = await httpClient.post(`/zuora/subscriptions/${subscriptionId}/pause`, pauseData);
    return response.data;
  }

  // Admin configuration methods
  async saveAdminConfig(config: {
    clientId: string;
    clientSecret: string;
    tenantId: string;
    baseUrl: string;
  }): Promise<any> {
    const response = await httpClient.post('/admin/config', config);
    return response.data;
  }

  async testConnection(config: {
    clientId: string;
    clientSecret: string;
    tenantId: string;
    baseUrl: string;
  }): Promise<any> {
    const response = await httpClient.post('/admin/config/test', config);
    return response.data;
  }

  async getConfigStatus(): Promise<any> {
    const response = await httpClient.get('/admin/config/status');
    return response.data;
  }

  // Resume subscription
  async resumeSubscription(subscriptionId: string, resumeData?: ResumeSubscriptionRequest): Promise<any> {
    const response = await httpClient.post(`/zuora/subscriptions/${subscriptionId}/resume`, resumeData);
    return response.data;
  }

  // Immediate suspend using Orders API
  async suspendSubscriptionImmediate(accountNumber: string, subscriptionNumber: string): Promise<any> {
    const response = await httpClient.post('/zuora/orders/suspend-immediate', {
      accountNumber,
      subscriptionNumber
    });
    return response.data;
  }

  // Cancel subscription
  async cancelSubscription(subscriptionId: string, cancelData: CancelSubscriptionRequest): Promise<any> {
    const payload = { cancellationPolicy: 'EndOfCurrentTerm', ...cancelData } as CancelSubscriptionRequest;
    const response = await httpClient.post(`/zuora/subscriptions/${subscriptionId}/cancel`, payload);
    return response.data;
  }

  // Get subscription rate plans
  async getSubscriptionRatePlans(subscriptionId: string): Promise<any> {
    const response = await httpClient.get(`/zuora/subscriptions/${subscriptionId}`);
    return response.data;
  }

  // Update payment method
  async updatePaymentMethod(paymentMethodId: string, updateData: any): Promise<any> {
    const response = await httpClient.put(`/zuora/payment-methods/${paymentMethodId}`, updateData);
    return response.data;
  }

  // Get all payment methods for an account
  async getAllPaymentMethods(accountKey: string, options?: { isDefaultOnly?: boolean; isActiveOnly?: boolean }): Promise<any> {
    const params = new URLSearchParams();
    if (options?.isDefaultOnly) params.append('isDefaultOnly', 'true');
    if (options?.isActiveOnly) params.append('isActiveOnly', 'true');
    
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await httpClient.get(`/zuora/accounts/${accountKey}/payment-methods${queryString}`);
    return response.data;
  }

  // Set default payment method for an account
  async setDefaultPaymentMethod(accountKey: string, paymentMethodId: string, autoPay?: boolean): Promise<any> {
    const data: any = { defaultPaymentMethodId: paymentMethodId };
    if (autoPay !== undefined) {
      data.autoPay = autoPay;
    }
    const response = await httpClient.put(`/zuora/accounts/${accountKey}/default-payment-method`, data);
    return response.data;
  }

  async getInvoiceFiles(invoiceKey: string): Promise<any> {
    const response = await httpClient.get(`/zuora/invoices/${invoiceKey}/files`);
    return response.data;
  }

  // Download file
  async downloadFile(fileId: string): Promise<Blob> {
    const response = await httpClient.get(`/zuora/files/${fileId}`, { responseType: 'blob' });
    return response.data;
  }

  // Get product rate plans (filtered by IncludeonPricePagePlan__c)
  async getProductRatePlans(): Promise<any> {
    const response = await httpClient.get('/zuora/catalog/rate-plans');
    return response.data;
  }

  // Get product rate plan charges with pricing
  async getRatePlanCharges(ratePlanId: string): Promise<any> {
    const response = await httpClient.get(`/zuora/rate-plan-charges/${ratePlanId}`);
    return response.data;
  }

  // Get features for a product rate plan
  async getFeatures(productRatePlanId?: string): Promise<any> {
    const params = productRatePlanId ? { productRatePlanId } : {};
    const response = await httpClient.get('/zuora/features', { params });
    return response.data;
  }

  // Change subscription plan
  async changePlan(data: {
    accountNumber: string;
    subscriptionNumber: string;
    currentRatePlanId: string;
    newProductRatePlanId: string;
  }): Promise<any> {
    const response = await httpClient.post('/zuora/subscriptions/change-plan', data);
    return response.data;
  }

  // Get contact details
  async getContact(contactId: string): Promise<any> {
    const response = await httpClient.get(`/zuora/contacts/${contactId}`);
    return response.data;
  }

  // Update account information
  async updateAccount(accountKey: string, data: any): Promise<any> {
    const response = await httpClient.put(`/zuora/accounts/${accountKey}`, data);
    return response.data;
  }

  // Get billing preview for an account
  async getBillingPreview(accountKey: string, targetDate?: string): Promise<any> {
    const response = await httpClient.post('/zuora/billing-preview', {
      accountNumber: accountKey,
      targetDate
    });
    return response.data;
  }

  // Get invoice balances for payment status
  async getInvoiceBalances(accountKey: string): Promise<any> {
    const response = await httpClient.get(`/zuora/accounts/${accountKey}/invoice-balances`);
    return response.data;
  }

  // Create account
  async createAccount(data: {
    name: string;
    currency?: string;
    billToContact: any;
    creditCard?: any;
    autoPay?: boolean;
    billCycleDay?: number;
  }): Promise<any> {
    const response = await httpClient.post('/zuora/accounts', data);
    return response.data;
  }

  // Create order
  async createOrder(data: {
    accountId?: string;
    accountNumber?: string;
    subscriptions: Array<{ productRatePlanId: string }>;
    currency?: string;
  }): Promise<any> {
    const response = await httpClient.post('/zuora/orders', data);
    return response.data;
  }

  // Create credit card payment method for an account
  async createCreditCardPaymentMethod(data: {
    accountId?: string;
    accountNumber?: string;
    creditCard: {
      cardNumber: string;
      cardHolderName: string;
      expirationMonth: number;
      expirationYear: number;
      securityCode: string;
      makeDefault?: boolean;
    };
  }): Promise<any> {
    const response = await httpClient.post('/zuora/payment-methods/credit-card', data);
    return response.data;
  }

  // Create bill run to generate and post invoices
  async createBillRun(data: {
    accountNumber?: string;
    accountId?: string;
    targetDate?: string;
    subscriptionNumbers?: string[];
    subscriptionIds?: string[];
  }): Promise<any> {
    const response = await httpClient.post('/zuora/bill-runs', data);
    return response.data;
  }

  // Create payment run to collect payments
  async createPaymentRun(data: {
    accountNumber?: string;
    accountId?: string;
    paymentMethodId?: string;
    invoiceIds?: string[];
  }): Promise<any> {
    const response = await httpClient.post('/zuora/payment-runs', data);
    return response.data;
  }
}

// Create singleton instance
export const zuoraApiClient = new ApiClient();
