/**
 * Constants for checkout flow
 */

export const DEFAULT_CURRENCY = "EUR";

export const CHECKOUT_STEPS = [
  { id: 1, title: "Account Information" },
  { id: 2, title: "Payment Method" },
  { id: 3, title: "Review & Confirm" },
] as const;

export const CHECKOUT_STEP_NAMES = {
  ACCOUNT_INFO: 1,
  PAYMENT_METHOD: 2,
  REVIEW_CONFIRM: 3,
} as const;

/**
 * Error messages for checkout flow
 */
export const CHECKOUT_ERRORS = {
  EMPTY_CART: "Your cart is empty. Please add a plan first.",
  VALIDATION_FAILED: "Please fill in all required fields correctly.",
  ACCOUNT_CREATION_FAILED: "Failed to create account",
  ACCOUNT_NO_IDENTIFIER: "Account created but no accountNumber or accountId returned",
  PAYMENT_METHOD_NO_IDENTIFIER: "Cannot create payment method: No account identifier available",
  ORDER_CREATION_FAILED: "Failed to create order",
  BILL_RUN_FAILED: "Failed to create bill run",
  PAYMENT_RUN_FAILED: "Failed to collect payment",
  SERVER_ERROR: "Server error. Please try again later.",
} as const;

/**
 * Success messages for checkout flow
 */
export const CHECKOUT_SUCCESS = {
  ORDER_COMPLETE: "Order completed successfully!",
  ACCOUNT_CREATED: "Account created successfully",
  PAYMENT_METHOD_ADDED: "Payment method added successfully",
  ORDER_CREATED: "Order created successfully",
  BILL_RUN_CREATED: "Bill run created successfully",
  PAYMENT_COLLECTED: "Payment collected successfully",
} as const;

