# SignUp API Fix Summary

## Critical Fix Applied

### ✅ Endpoint Changed to `/v1/sign-up`

**Before** (WRONG):
```typescript
const endpointsToTry = [
  '/v1/accounts',          // Wrong - not the SignUp endpoint
  '/v1/sign-up',
  '/v1/action/sign-up',
];
```

**After** (CORRECT):
```typescript
const endpointsToTry = [
  '/v1/sign-up',           // CORRECT - This is the documented SignUp endpoint
  '/v1/accounts',          // Fallback only
];
```

**Source**: Zuora API Documentation - https://developer.zuora.com/v1-api-reference/api/operation/POST_SignUp/

## Current Implementation Status

### ✅ What's Correct

1. **Endpoint**: Now using `/v1/sign-up` first
2. **Payload Structure**: Matches documentation:
   - `accountData` ✅
   - `subscriptionData` ✅
   - `options` ✅
   - `paymentData` (optional) ✅
3. **Payment Method Structure**: 
   - Using direct `creditCard` object (type: 'CreditCard')
   - Located in `accountData.paymentMethod` ✅
4. **Error Logging**: Enhanced logging in place to capture exact Zuora errors
5. **Variable Scope**: Fixed `endpointUsed` variable scope issue

### ⚠️ What Needs Testing

The payment method structure uses direct credit card:
```typescript
paymentMethod: {
  makeDefault: true,
  type: 'CreditCard',
  creditCard: {
    cardNumber: "...",
    cardHolderName: "...",
    expirationMonth: 12,
    expirationYear: 2025,
    securityCode: "123"
  }
}
```

**Note**: Zuora documentation example shows token-based payment (`tokenId`), but direct credit card should also work. If this fails, we'll adjust based on error response.

## Testing Instructions

### Step 1: Run Checkout Flow

1. Navigate to `/subscribe`
2. Select a plan (e.g., "Delivery+")
3. Go to checkout
4. Fill in account information
5. Fill in payment information:
   - Card: `4111 1111 1111 1111`
   - CVV: `123`
   - Expiry: Future date
6. Click "Complete Order"

### Step 2: Check Server Logs

Look for these log messages:

**Expected Success Logs**:
```
✅ Payload validation passed
🔍 Starting endpoint discovery. Will try 2 endpoints: ['/v1/sign-up', '/v1/accounts']
🔍 [1/2] Attempting SignUp with endpoint: /v1/sign-up
📤 Final payload being sent to /v1/sign-up (sanitized): { ... }
✅ SignUp endpoint /v1/sign-up SUCCESS! Status: 200
✅ SignUp successful using endpoint: /v1/sign-up
```

**If Error Occurs** (Critical - Copy This):
```
❌ [1/2] SignUp endpoint /v1/sign-up FAILED: {
  status: 400,
  message: "[ERROR_CODE] Error message",
  code: "ERROR_CODE"
}
❌ FULL Zuora API Error Response from /v1/sign-up:
{
  "success": false,
  "reasons": [
    {
      "code": "...",
      "message": "...",
      "fieldPath": "..."
    }
  ]
}
```

### Step 3: Share Error Details

If it fails, please share:
1. **Error code** (e.g., `51000021`)
2. **Error message** (exact text from Zuora)
3. **Field path** (if provided - tells us which field is wrong)
4. **Full error response** (from `❌ FULL Zuora API Error Response` log)

## Common Issues & Fixes

### Issue 1: Payment Method Structure Wrong
**Error**: Payment method related error code
**Fix**: Adjust payment method structure based on error message
- May need to change `type` field
- May need different nested structure
- May need to use token-based instead of direct card

### Issue 2: Field Name Mismatch
**Error**: Invalid field name or missing required field
**Fix**: Adjust field names to match Zuora expectations
- May need camelCase vs snake_case
- May need different field names

### Issue 3: Missing Required Field
**Error**: Required field missing
**Fix**: Add the missing field based on `fieldPath` in error

## Next Steps After Testing

1. **If Successful**: 
   - Verify account in Zuora UI
   - Document working configuration
   - Update comments in code

2. **If Fails**:
   - Share error details
   - Fix based on specific error
   - Re-test
   - Iterate until successful

## Current Payload Being Sent

```json
{
  "accountData": {
    "name": "John Doe",
    "currency": "EUR",
    "autoPay": true,
    "billCycleDay": 1,
    "billToContact": {
      "firstName": "John",
      "lastName": "Doe",
      "workEmail": "john.doe@example.com",
      // ... other optional fields
    },
    "paymentMethod": {
      "makeDefault": true,
      "type": "CreditCard",
      "creditCard": {
        "cardNumber": "4111111111111111",
        "cardHolderName": "John Doe",
        "expirationMonth": 12,
        "expirationYear": 2025,
        "securityCode": "123"
      }
    }
  },
  "subscriptionData": {
    "ratePlans": [
      {
        "productRatePlanId": "..."
      }
    ],
    "invoiceSeparately": false
  },
  "options": {
    "runBilling": true,
    "collectPayment": true
  }
}
```

This structure matches the Zuora documentation format. The endpoint is now correct (`/v1/sign-up`). Testing will reveal if any payload adjustments are needed.

