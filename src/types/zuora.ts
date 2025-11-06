// Zuora API Types
export interface ZuoraConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  tenantId: string;
}

export interface ZuoraAuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export interface ZuoraAccount {
  Id: string;
  Name: string;
  AccountNumber: string;
  Status: string;
  Currency: string;
  BillToId: string;
  SoldToId: string;
  CreatedDate: string;
  UpdatedDate: string;
  DefaultPaymentMethodId?: string;
}

export interface ZuoraSubscription {
  Id: string;
  SubscriptionNumber: string;
  Status: string;
  TermStartDate: string;
  TermEndDate: string | null; // Can be null for evergreen
  TermType: string;
  RatePlanName: string | null;
  ProductName: string | null;
  AutoPay?: string;
  Source?: string;
          state?: 'active' | 'paused' | 'cancelled' | 'suspended';
  contracted_mrr?: number;
  salesPrice?: number;
}

export interface ZuoraPaymentMethod {
  id: string;
  paymentMethodType?: string;
  creditCardType?: string;
  creditCardNumber?: string;
  creditCardExpirationMonth?: number;
  creditCardExpirationYear?: number;
  status?: string;
  // Legacy fields for backwards compatibility
  Id?: string;
  AccountId?: string;
  Type?: string;
  CreditCardType?: string;
  CreditCardMaskNumber?: string;
  CreditCardExpirationMonth?: number;
  CreditCardExpirationYear?: number;
  BankAccountType?: string;
  BankAccountMaskNumber?: string;
  BankAccountNumber?: string;
  BankRoutingNumber?: string;
  Status?: string;
  CreatedDate?: string;
  UpdatedDate?: string;
}

export interface ZuoraInvoice {
  // Primary fields (uppercase)
  Id?: string;
  InvoiceNumber?: string;
  AccountId?: string;
  Status?: string;
  InvoiceDate?: string;
  DueDate?: string;
  Amount?: number;
  Balance?: number;
  Currency?: string;
  CreatedDate?: string;
  UpdatedDate?: string;
  // Alternative fields (lowercase)
  id?: string;
  invoiceNumber?: string;
  accountId?: string;
  status?: string;
  invoiceDate?: string;
  dueDate?: string;
  amount?: number;
  balance?: number;
  currency?: string;
  createdDate?: string;
  updatedDate?: string;
}

export interface ZuoraError {
  success: boolean;
  reasons: Array<{
    code: number;
    message: string;
  }>;
}

// Frontend-specific types that map to Zuora data
export interface AccountState {
  name: string;
  email?: string;
  accountKey: string;        // Zuora Account Key (e.g., A00001234)
  subscriptionId?: string;   // Optional, if user knows it (e.g., A-S00012345)
  zuoraAccountId?: string;   // Internal Zuora account ID
}

export interface BootstrapData {
  paymentMethods?: ZuoraPaymentMethod[];
  subscription?: ZuoraSubscription | null;
  invoices?: ZuoraInvoice[];
  account?: ZuoraAccount;
  payments?: any[];
}

export interface PauseSubscriptionRequest {
  pause_date?: string;
  pause_at?: 'invoice_period_end';
  pause_interval: 'day' | 'week' | 'month' | 'year';
  pause_interval_count: number;
}

export interface ResumeSubscriptionRequest {
  resumePolicy: 'Today' | 'FixedPeriodsFromSuspendDate' | 'SpecificDate' | 'FixedPeriodsFromToday' | 'suspendDate';
  extendsTerm?: boolean;
  contractEffectiveDate?: string; // YYYY-MM-DD format
  resumeSpecificDate?: string; // Required if resumePolicy is 'SpecificDate'
  resumePeriods?: string; // Required if resumePolicy is 'FixedPeriodsFromSuspendDate' or 'FixedPeriodsFromToday'
  resumePeriodsType?: 'Day' | 'Week' | 'Month' | 'Year';
}

export interface CancelSubscriptionRequest {
  cancellationPolicy: 'EndOfCurrentTerm' | 'EndOfLastInvoicePeriod' | 'SpecificDate';
  cancellationEffectiveDate?: string; // required if SpecificDate
  runBilling?: boolean;
  collect?: boolean;
  targetDate?: string;
}

// Orders API types for immediate suspension
export interface SuspendOrderRequest {
  accountNumber: string;
  subscriptionNumber: string;
}

export interface OrdersApiResponse {
  success: boolean;
  orderNumber?: string;
  status?: string;
  subscriptions?: any[];
}

// Account Settings types
export interface UpdateAccountRequest {
  name?: string;
  billToContact?: {
    workEmail?: string;
    personalEmail?: string;
    firstName?: string;
    lastName?: string;
  };
  additionalEmailAddresses?: string[];
}

export interface Contact {
  Id: string;
  FirstName?: string;
  LastName?: string;
  WorkEmail?: string;
  PersonalEmail?: string;
  Phone?: string;
  Mobile?: string;
  Address1?: string;
  Address2?: string;
  City?: string;
  State?: string;
  PostalCode?: string;
  Country?: string;
  CreatedDate?: string;
  UpdatedDate?: string;
}

// Billing Preview types
export interface BillingPreviewItem {
  id: string;
  subscriptionName: string;
  subscriptionId: string;
  subscriptionNumber: string;
  serviceStartDate: string;
  serviceEndDate: string; // This is what we'll use for next bill date
  chargeAmount: number;
  chargeDescription?: string;
  chargeName: string;
  chargeNumber: string;
  chargeId: string;
  productName: string;
  quantity: number;
  taxAmount: number;
  unitOfMeasure?: string;
  chargeDate: string;
  chargeType: 'Recurring' | 'OneTime' | 'Usage';
  processingType: 'Charge' | 'Credit';
}

export interface BillingPreviewResponse {
  accountId: string;
  invoiceItems: BillingPreviewItem[];
  success: boolean;
}

// Payment Status types
export interface InvoiceBalance {
  id: string;
  invoiceNumber: string;
  balance: number;
  amount: number;
  dueDate: string;
  status: string;
}

export interface PaymentStatusResponse {
  totalBalance: number;
  hasOutstandingBalance: boolean;
  overdueCount: number;
  totalInvoices: number;
  invoices: InvoiceBalance[];
}

// Cart and Plan Selection types
export interface CartPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  productRatePlanId: string;
  features?: any[];
}

// Account Creation types
export interface CreateAccountRequest {
  name: string;
  currency?: string;
  billToContact: {
    firstName: string;
    lastName: string;
    workEmail?: string;
    personalEmail?: string;
    address1?: string;
    address2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    phone?: string;
  };
  creditCard?: {
    cardNumber: string;
    cardHolderName: string;
    expirationMonth: number;
    expirationYear: number;
    securityCode: string;
  };
  autoPay?: boolean;
  billCycleDay?: number;
}

export interface CreateAccountResponse {
  success: boolean;
  accountId: string;
  accountNumber: string;
  billToContactId?: string;
  soldToContactId?: string;
}

// Order Creation types
export interface OrderSubscription {
  productRatePlanId: string;
  chargeOverrides?: any[];
}

export interface CreateOrderRequest {
  accountId?: string;
  accountNumber?: string;
  subscriptions: OrderSubscription[];
  currency?: string;
  existingAccountNumber?: string;
}

export interface CreateOrderResponse {
  success: boolean;
  orderId?: string;
  orderNumber?: string;
  subscriptions?: Array<{
    id: string;
    subscriptionNumber: string;
    status: string;
  }>;
}

// Payment Method types
export interface CreatePaymentMethodRequest {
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
}

export interface CreatePaymentMethodResponse {
  success: boolean;
  paymentMethodId: string;
  paymentMethodNumber?: string;
}

// Bill Run types
export interface CreateBillRunRequest {
  accountNumber?: string;
  accountId?: string;
  targetDate?: string;
  subscriptionNumbers?: string[];
  subscriptionIds?: string[];
}

export interface CreateBillRunResponse {
  success: boolean;
  billRunId: string;
  billRunNumber?: string;
  status?: string;
  invoiceIds?: string[];
}

// Payment Run types
export interface CreatePaymentRunRequest {
  accountNumber?: string;
  accountId?: string;
  paymentMethodId?: string;
  invoiceIds?: string[];
}

export interface CreatePaymentRunResponse {
  success: boolean;
  paymentRunId: string;
  paymentRunNumber?: string;
  status?: string;
  paymentIds?: string[];
  paidAmount?: number;
}
