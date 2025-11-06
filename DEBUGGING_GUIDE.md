# Debugging Guide for Zuora SignUp API

## Recent Changes Made

### 1. Fixed Variable Scope
- **Fixed**: `endpointUsed` variable now declared at function scope (line 1287)
- **Result**: Eliminates `ReferenceError: endpointUsed is not defined`

### 2. Reordered Endpoints
- **Changed**: `/v1/accounts` is now tried FIRST (most likely endpoint)
- **Reason**: Zuora SignUp typically uses `/v1/accounts` with SignUp-specific payload structure
- **Order**: `/v1/accounts` → `/v1/sign-up` → `/v1/action/sign-up`

### 3. Enhanced Logging
- **Added**: Comprehensive payload validation before sending
- **Added**: Detailed error logging with Zuora error codes
- **Added**: Full payload structure logged (sanitized) before each API call
- **Added**: Specific error field paths when Zuora rejects requests

### 4. Payload Validation
- **Added**: Pre-flight validation for required fields:
  - `billToContact.firstName`
  - `billToContact.lastName`
  - `subscriptionData.ratePlans` (non-empty)

## What to Look for in Server Logs

### On Successful Request:
```
✅ Payload validation passed
🔍 Starting endpoint discovery. Will try 3 endpoints: [...]
🔍 [1/3] Attempting SignUp with endpoint: /v1/accounts
📤 Final payload being sent to /v1/accounts (sanitized): { ... }
✅ SignUp endpoint /v1/accounts SUCCESS! Status: 200
✅ SignUp successful using endpoint: /v1/accounts
✅ SignUp response received from /v1/accounts: { ... }
```

### On Failed Request (CRITICAL - Review These Carefully):
```
❌ [1/3] SignUp endpoint /v1/accounts FAILED: {
  status: 400,
  message: "[ERROR_CODE] Error message",
  code: "ERROR_CODE"
}
❌ FULL Zuora API Error Response from /v1/accounts:
{
  "success": false,
  "reasons": [
    {
      "code": "51000021",
      "message": "Invalid parameter(s): 'accountData, subscriptionData'",
      "fieldPath": "..."
    }
  ]
}
  Error 1: [51000021] Invalid parameter(s): 'accountData, subscriptionData'
    Field: ...
```

## Key Error Codes to Watch For

1. **51000021** - Invalid parameter(s): Usually means payload structure is wrong
2. **51000020** - Invalid format or value: Field value is incorrect
3. **53000001** - Required field missing: Missing required field
4. **53000002** - Invalid field value: Field value doesn't match expected format

## Current Payload Structure

The code sends this structure to Zuora:
```json
{
  "accountData": {
    "name": "...",
    "currency": "EUR",
    "autoPay": true,
    "billCycleDay": 1,
    "billToContact": {
      "firstName": "...",
      "lastName": "...",
      "workEmail": "...",
      // ... other optional fields
    },
    "paymentMethod": {
      "makeDefault": true,
      "type": "CreditCard",
      "creditCard": {
        "cardNumber": "...",
        "cardHolderName": "...",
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

## If Errors Persist

### Step 1: Check Server Logs
1. Look for the `❌ FULL Zuora API Error Response` section
2. Note the error code and message
3. Check if `fieldPath` is specified - this tells you which field is wrong

### Step 2: Analyze Error Message
- **"Invalid parameter(s): 'accountData, subscriptionData'"** 
  - Suggests Zuora doesn't recognize this structure
  - May need to use different payload format
  
- **"Required field missing"**
  - Check which field is missing from `fieldPath`
  - Add missing field to payload

- **"Invalid format or value"**
  - Check the field specified in `fieldPath`
  - Verify field format matches Zuora expectations

### Step 3: Common Issues

1. **Payload Structure Wrong**
   - Zuora may expect flat structure instead of nested
   - Or may need different top-level keys

2. **Field Names Wrong**
   - Zuora may expect `snake_case` instead of `camelCase`
   - Or specific field names

3. **Payment Method Structure**
   - Payment method structure may need adjustment
   - May need to be at different location in payload

### Step 4: Next Steps Based on Errors

**If you see error code 51000021**:
- This suggests the payload structure doesn't match what Zuora expects
- Need to research actual Zuora SignUp API documentation
- May need to adjust top-level keys or nesting

**If you see specific field errors**:
- Fix the specific field mentioned in `fieldPath`
- Verify field format and required values

## Testing Checklist

After these changes, when you run a test:

1. ✅ Check server logs for `✅ Payload validation passed`
2. ✅ Verify which endpoint is tried first (`/v1/accounts`)
3. ✅ Review full error response if it fails
4. ✅ Check error codes and field paths
5. ✅ Document what Zuora actually rejects
6. ✅ Use error information to fix payload structure

## What These Changes Enable

1. **Better Error Visibility**: You can now see exactly what Zuora rejects
2. **Payload Validation**: Catches issues before sending to Zuora
3. **Proper Endpoint Order**: Tries most likely endpoint first
4. **Detailed Logging**: Every step is logged for debugging
5. **Error Code Extraction**: Zuora error codes are clearly displayed

The enhanced logging will show you exactly what Zuora doesn't like, which will guide the next fix.

