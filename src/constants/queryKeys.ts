// Query key constants for React Query
// Ensures consistency and prevents typos in query keys

export const QUERY_KEYS = {
  // Bootstrap data (main account data)
  BOOTSTRAP: (accountId: string) => ['bootstrap', accountId] as const,
  
  // Contact data
  CONTACT: (contactId: string) => ['contact', contactId] as const,
  
  // Payment methods
  PAYMENT_METHODS: (accountId: string) => ['payment-methods', accountId] as const,
  ALL_PAYMENT_METHODS: (accountId: string) => ['allPaymentMethods', accountId] as const,
  
  // Subscriptions
  SUBSCRIPTION: (subscriptionId: string) => ['subscription', subscriptionId] as const,
  SUBSCRIPTION_RATE_PLANS: (subscriptionId: string) => ['subscription-rate-plans', subscriptionId] as const,
  
  // Invoices
  INVOICES: (accountId: string) => ['invoices', accountId] as const,
  INVOICE_FILES: (invoiceKey: string) => ['invoice-files', invoiceKey] as const,
  
  // Product catalog
  PRODUCT_RATE_PLANS: ['product-rate-plans'] as const,
  RATE_PLAN_CHARGES: (ratePlanId: string) => ['rate-plan-charges', ratePlanId] as const,
  FEATURES: (productRatePlanId?: string) => 
    productRatePlanId ? ['features', productRatePlanId] as const : ['features'] as const,
  
  // Admin configuration
  ADMIN_CONFIG_STATUS: ['admin-config-status'] as const,
  
  // Health check
  HEALTH_CHECK: ['health-check'] as const,
} as const;

// Type for query key values
export type QueryKey = typeof QUERY_KEYS[keyof typeof QUERY_KEYS];

// Helper function to create query key arrays
export const createQueryKey = <T extends (...args: any[]) => readonly unknown[]>(
  keyFactory: T,
  ...args: Parameters<T>
): ReturnType<T> => {
  return keyFactory(...args);
};

// Helper to invalidate related queries
export const getRelatedQueryKeys = (accountId: string) => ({
  bootstrap: QUERY_KEYS.BOOTSTRAP(accountId),
  paymentMethods: QUERY_KEYS.PAYMENT_METHODS(accountId),
  allPaymentMethods: QUERY_KEYS.ALL_PAYMENT_METHODS(accountId),
  invoices: QUERY_KEYS.INVOICES(accountId),
});
