/**
 * Types for checkout flow
 */

import { CreateAccountResponse, CreateOrderResponse, CreateBillRunResponse, CreatePaymentRunResponse } from './zuora';

/**
 * Result of a checkout step execution
 */
export interface CheckoutStepResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  errorCode?: string;
}

/**
 * State of account creation step
 */
export interface AccountStepResult extends CheckoutStepResult {
  data?: {
    accountId: string;
    accountNumber: string;
  };
}

/**
 * State of payment method creation step
 */
export interface PaymentMethodStepResult extends CheckoutStepResult {
  data?: {
    paymentMethodId: string;
  };
}

/**
 * State of order creation step
 */
export interface OrderStepResult extends CheckoutStepResult {
  data?: {
    orderNumber: string;
    subscriptionNumber: string;
    subscriptionId: string;
  };
}

/**
 * State of bill run step
 */
export interface BillRunStepResult extends CheckoutStepResult {
  data?: {
    billRunId: string;
    invoiceIds: string[];
  };
}

/**
 * State of payment run step
 */
export interface PaymentRunStepResult extends CheckoutStepResult {
  data?: {
    paymentRunId: string;
    paidAmount: number;
  };
}

/**
 * Complete checkout state tracking
 */
export interface CheckoutState {
  account?: AccountStepResult;
  paymentMethod?: PaymentMethodStepResult;
  order?: OrderStepResult;
  billRun?: BillRunStepResult;
  paymentRun?: PaymentRunStepResult;
}

/**
 * API Response types with proper structure
 */
export interface AccountApiResponse extends CreateAccountResponse {
  success: boolean;
  accountId: string;
  accountNumber: string;
  error?: string;
}

export interface PaymentMethodApiResponse {
  success: boolean;
  id?: string;
  paymentMethodId?: string;
  error?: string;
}

export interface OrderApiResponse extends CreateOrderResponse {
  success: boolean;
  error?: string;
}

export interface BillRunApiResponse extends CreateBillRunResponse {
  success: boolean;
  error?: string;
}

export interface PaymentRunApiResponse extends CreatePaymentRunResponse {
  success: boolean;
  error?: string;
}

