// Route constants for type safety and consistency
export const ROUTES = {
  // Main routes
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  SUBSCRIPTION: '/subscription',
  SUBSCRIBE: '/subscribe',
  CHECKOUT: '/checkout',
  BILLING: '/billing',
  PAYMENT: '/payment',
  SETTINGS: '/settings',
  
  // API routes (for reference)
  API: {
    HEALTH: '/api/health',
    BOOTSTRAP: (accountId: string) => `/api/zuora/bootstrap/${accountId}`,
    ACCOUNT: (accountId: string) => `/api/zuora/accounts/${accountId}`,
    CONTACT: (contactId: string) => `/api/zuora/contacts/${contactId}`,
    PAYMENT_METHODS: (accountId: string) => `/api/zuora/accounts/${accountId}/payment-methods`,
    SUBSCRIPTION_CANCEL: (subscriptionId: string) => `/api/zuora/subscriptions/${subscriptionId}/cancel`,
    SUBSCRIPTION_PAUSE: (subscriptionId: string) => `/api/zuora/subscriptions/${subscriptionId}/pause`,
    SUBSCRIPTION_RESUME: (subscriptionId: string) => `/api/zuora/subscriptions/${subscriptionId}/resume`,
    SUBSCRIPTION_CHANGE_PLAN: '/api/zuora/subscriptions/change-plan',
    INVOICE_DOWNLOAD: (invoiceKey: string) => `/api/zuora/invoices/${invoiceKey}/download`,
    ADMIN_CONFIG: '/api/admin/config',
    ADMIN_CONFIG_TEST: '/api/admin/config/test',
    ADMIN_CONFIG_STATUS: '/api/admin/config/status',
  }
} as const;

// Type for route values
export type RouteValue = typeof ROUTES[keyof typeof ROUTES];

// Helper function to check if a path is a valid route
export const isValidRoute = (path: string): boolean => {
  const validRoutes = Object.values(ROUTES).filter(value => 
    typeof value === 'string' && value.startsWith('/')
  );
  return validRoutes.includes(path as RouteValue);
};
