/**
 * Utility functions for checkout flow
 */

/**
 * Detects card type from card number
 * Matches the cardType enum used in AddPaymentMethodModal
 */
export function detectCardType(cardNumber: string): string {
  const cleaned = cardNumber.replace(/\s/g, '');
  const firstDigit = cleaned.charAt(0);
  const firstTwoDigits = cleaned.substring(0, 2);
  
  // Visa: starts with 4
  if (firstDigit === '4') return "Visa";
  
  // MasterCard: starts with 51-55 or 2221-2720
  if (firstTwoDigits >= '51' && firstTwoDigits <= '55') return "MasterCard";
  if (cleaned >= '2221' && cleaned < '2721') return "MasterCard";
  
  // American Express: starts with 34 or 37
  if (firstTwoDigits === '34' || firstTwoDigits === '37') return "AmericanExpress";
  
  // Discover: starts with 6011, 65, or 644-649
  if (cleaned.startsWith('6011')) return "Discover";
  if (firstTwoDigits === '65') return "Discover";
  if (cleaned >= '644' && cleaned < '650') return "Discover";
  
  // JCB: starts with 35
  if (firstTwoDigits === '35') return "JCB";
  
  // Diners: starts with 30, 36, or 38
  if (firstTwoDigits === '30' || firstTwoDigits === '36' || firstTwoDigits === '38') return "Diners";
  
  // Default to Visa for unknown/test cards (e.g., 4111...)
  return "Visa";
}

/**
 * Formats date to YYYY-MM-DD format for Zuora API
 */
export function formatDate(date: Date = new Date()): string {
  return date.toISOString().split('T')[0];
}

/**
 * Extracts and validates account identifiers from account creation response
 */
export interface AccountIdentifiers {
  accountNumber: string | undefined;
  accountId: string | undefined;
  isValid: boolean;
}

export function getAccountIdentifier(accountResponse: {
  accountNumber?: string;
  accountId?: string;
  success?: boolean;
}): AccountIdentifiers {
  const accountNumber = accountResponse.accountNumber;
  const accountId = accountResponse.accountId;
  const isValid = !!(accountNumber || accountId);

  return {
    accountNumber,
    accountId,
    isValid,
  };
}

/**
 * Extracts currency from cart items with validation
 */
export function getCurrencyFromCart(
  cartItems: Array<{ currency?: string }>,
  defaultCurrency: string = "EUR"
): string {
  if (cartItems.length === 0) {
    console.warn('⚠️  Cart is empty, using', defaultCurrency, 'as fallback');
    return defaultCurrency;
  }
  
  // Get currency from first item
  const currency = cartItems[0]?.currency;
  
  // Validate all items have same currency (log warning if different)
  const uniqueCurrencies = new Set(
    cartItems.map(item => item.currency).filter(Boolean)
  );
  
  if (uniqueCurrencies.size > 1) {
    console.warn(
      '⚠️  Multiple currencies in cart, using first item currency:',
      currency
    );
  }
  
  return currency || defaultCurrency;
}

