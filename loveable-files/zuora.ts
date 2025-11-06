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
  Name: string;
  AccountId: string;
  Status: string;
  TermStartDate: string;
  TermEndDate: string;
  AutoRenew: boolean;
  CancelledDate?: string;
  CreatedDate: string;
  UpdatedDate: string;
  SubscriptionNumber: string;
}

export interface ZuoraPaymentMethod {
  Id: string;
  AccountId: string;
  Type: string;
  CreditCardType?: string;
  CreditCardMaskNumber?: string;
  CreditCardExpirationMonth?: number;
  CreditCardExpirationYear?: number;
  BankAccountType?: string;
  BankAccountMaskNumber?: string;
  BankAccountNumber?: string;
  BankRoutingNumber?: string;
  Status: string;
  CreatedDate: string;
  UpdatedDate: string;
}

export interface ZuoraInvoice {
  Id: string;
  InvoiceNumber: string;
  AccountId: string;
  Status: string;
  InvoiceDate: string;
  DueDate: string;
  Amount: number;
  Balance: number;
  Currency: string;
  CreatedDate: string;
  UpdatedDate: string;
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
}
