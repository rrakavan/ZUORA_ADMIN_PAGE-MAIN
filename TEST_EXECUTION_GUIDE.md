# Test Execution Guide

## Prerequisites

1. **Backend Server Running**
   - Server should be running on default port
   - Zuora credentials configured in `.env` file
   - Server logs visible in terminal

2. **Frontend Running**
   - Frontend should be accessible (check console output for port)
   - Browser DevTools open (Network + Console tabs)

3. **Zuora Sandbox Access**
   - Access to Zuora sandbox at `test.zuora.com`
   - Login credentials available
   - Navigate to "Customers" > "Customer Accounts" page

## Test Execution Steps

### Test Case 1: Happy Path - Create Account Successfully

#### Step 1: Prepare Test Data
- **First Name**: `TestUser`
- **Last Name**: `AutoTest[timestamp]` (e.g., `AutoTest20251115`)
- **Email**: `test.autotest+[timestamp]@example.com` (replace [timestamp] with current date/time)
- **Plan**: "Delivery+" (or first available plan)
- **Card Number**: `4111 1111 1111 1111`
- **CVV**: `123`
- **Expiration**: `12/2025` (or any future date)

#### Step 2: Execute Frontend Flow

1. **Navigate to Subscribe Page**
   - Open browser to frontend URL (e.g., `http://localhost:5174/`)
   - Navigate to `/subscribe`
   - Verify plans are loaded

2. **Add Plan to Cart**
   - Click "Select Plan" on "Delivery+" (or available plan)
   - Verify cart prompt appears
   - Verify plan added to cart (check cart icon badge)

3. **Go to Checkout**
   - Click cart icon in header
   - Verify cart drawer shows plan
   - Click "Go to Checkout" button

4. **Fill Step 1: Account Information**
   - First Name: `TestUser`
   - Last Name: `AutoTest20251115` (use current date/time)
   - Email: `test.autotest+20251115@example.com`
   - (Optional fields can be left empty or filled)
   - Click "Next"
   - **VERIFY**: No API calls in Network tab

5. **Fill Step 2: Payment Method**
   - Verify cardholder name auto-populated as "TestUser AutoTest20251115"
   - Card Number: `4111 1111 1111 1111`
   - Expiration Month: `12`
   - Expiration Year: `2025` (or later)
   - CVV: `123`
   - Click "Next"
   - **VERIFY**: No API calls in Network tab

6. **Review Step 3**
   - Verify all information displayed correctly
   - Verify cart items shown
   - Click "Complete Order"
   - **VERIFY**: 
     - Button shows "Processing..." with spinner
     - **ONLY ONE** API call to `/api/zuora/sign-up` appears in Network tab
     - Success response received

7. **Verify Success**
   - Success modal appears
   - Account number displayed (e.g., `A00000XXX`)
   - Success toast message appears
   - User redirected to dashboard

#### Step 3: Verify in Zuora UI

1. **Login to Zuora**
   - Open `test.zuora.com`
   - Login with credentials
   - Navigate to "Customers" > "Customer Accounts"

2. **Search for Created Account**
   - Use search/filter to find account by:
     - Account Number (from success message)
     - Customer Name: `TestUser AutoTest20251115`
   
3. **Verify Account Details**
   - ✅ Account appears in list
   - ✅ Status is "ACTIVE"
   - ✅ Customer Name matches: `TestUser AutoTest20251115`
   - ✅ Account Number matches (from success message)

4. **Verify Subscription**
   - Click on account to view details
   - Navigate to Subscriptions tab/section
   - ✅ Subscription is created
   - ✅ Subscription status is "Active"
   - ✅ Plan name matches selected plan (e.g., "Delivery+")

5. **Verify Payment Method**
   - Navigate to Payment Methods section
   - ✅ Payment method is added
   - ✅ Card number ends in `1111` (last 4 digits of test card)
   - ✅ Payment method is set as default

#### Step 4: Check Server Logs

Review server terminal output for:

1. **Request Received**
   ```
   Sign up request received: { ... }
   ```

2. **Endpoint Discovery**
   ```
   🔍 Starting endpoint discovery. Will try 3 endpoints: [...]
   🔍 [1/3] Attempting SignUp with endpoint: /v1/sign-up
   ```

3. **Success Logs** (one of these should appear)
   ```
   ✅ SignUp endpoint /v1/sign-up SUCCESS! Status: 200
   ```
   OR
   ```
   ✅ SignUp endpoint /v1/accounts SUCCESS! Status: 200
   ```

4. **Response Details**
   ```
   ✅ SignUp response received from [endpoint]: {
     success: true,
     accountNumber: 'A00000XXX',
     subscriptionNumber: '...',
     ...
   }
   ```

5. **Verify No Errors**
   - No `ReferenceError: endpointUsed is not defined`
   - No 500 errors
   - No unhandled exceptions

## Success Criteria Checklist

- [ ] ✅ No ReferenceError in server logs
- [ ] ✅ API call happens ONLY on "Complete Order" button click
- [ ] ✅ Only ONE API call to `/api/zuora/sign-up`
- [ ] ✅ Account created successfully (account number returned)
- [ ] ✅ Account appears in Zuora UI Accounts list
- [ ] ✅ Account status is "ACTIVE" in Zuora
- [ ] ✅ Subscription created in Zuora
- [ ] ✅ Payment method added in Zuora
- [ ] ✅ Success modal displays correctly
- [ ] ✅ User redirected to dashboard
- [ ] ✅ Server logs show successful endpoint discovery
- [ ] ✅ No errors in browser console
- [ ] ✅ No errors in server logs

## Troubleshooting

### If API call fails:

1. **Check Server Logs**
   - Look for endpoint discovery logs
   - Check which endpoints were tried
   - Review error messages from Zuora

2. **Check Zuora API Response**
   - Look for error codes (e.g., `[51000021]`)
   - Review full error response in logs
   - Check if payload structure is correct

3. **Verify Zuora Credentials**
   - Check `.env` file has correct credentials
   - Verify authentication is working
   - Check Zuora API connection

### If account doesn't appear in Zuora:

1. **Check Account Number**
   - Verify account number from success message
   - Search by account number in Zuora
   - Try searching by customer name

2. **Check Zuora Permissions**
   - Verify user has access to view accounts
   - Check if account was created but in different sandbox/environment

3. **Check Server Logs**
   - Verify API call succeeded
   - Check if account number was returned
   - Review any warnings or errors

## Documenting Results

After each test:

1. **Record Test Result**
   - Success/Failure
   - Account number created
   - Endpoint that worked (from server logs)
   - Any errors encountered

2. **Update TEST_CASES.md**
   - Mark test case as executed
   - Document actual results
   - Note any deviations from expected behavior

3. **Update Code Comments**
   - Document which endpoint works
   - Update comments with working configuration
   - Remove unsuccessful endpoint attempts if one clearly works

## Next Steps After Successful Test

1. Execute additional test cases (validation, error handling)
2. Document working endpoint in code comments
3. Clean up code (remove unused endpoint attempts if applicable)
4. Update README with verified endpoint information

