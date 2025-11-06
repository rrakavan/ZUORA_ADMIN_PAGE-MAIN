# Checkout Flow Test Cases

## Test Case 1: Happy Path - Complete Checkout Successfully
**Objective**: Verify successful subscription creation with valid data

**Test Steps**:
1. Navigate to `/subscribe`
2. Select "Delivery+" plan (or any available plan)
3. Click "Select Plan" - verify plan added to cart
4. Click cart icon in header - verify cart drawer shows plan
5. Click "Go to Checkout" from cart drawer
6. **Step 1**: Fill in Account Information
   - First Name: `John`
   - Last Name: `Doe`
   - Email: `john.doe@example.com`
   - (Optional fields can be left empty or filled)
7. Click "Next"
8. **Step 2**: Fill in Payment Method
   - Card Number: `4111 1111 1111 1111`
   - Cardholder Name: Should auto-populate as "John Doe" (verify this)
   - Expiration Month: `12`
   - Expiration Year: `2025` (or later)
   - CVV: `123`
9. Click "Next"
10. **Step 3**: Review Information
    - Verify all entered information is displayed correctly
    - Verify cart items are shown
11. Click "Complete Order"
12. Verify loading state (button shows "Processing...")
13. **VERIFY**: API call happens ONLY ONCE (check network tab)
14. Verify success modal appears
15. Verify account number is displayed in success message
16. Verify redirect to dashboard
17. Verify cart is cleared
18. Verify user is logged in with new account

**Expected Results**:
- ✅ All form validation passes
- ✅ API call happens ONLY when "Complete Order" is clicked
- ✅ Subscription is created in Zuora
- ✅ Account is created successfully
- ✅ Payment is collected (if autoPay is true)
- ✅ Success message is clear and informative

---

## Test Case 2: Validation - Missing Required Fields
**Objective**: Verify form validation prevents submission with missing fields

**Test Steps**:
1. Navigate to checkout with plan in cart
2. **Step 1**: Leave First Name empty, fill other required fields
3. Click "Next"
4. Verify error message appears about missing First Name
5. Fill First Name
6. Click "Next"
7. **Step 2**: Leave Card Number empty
8. Click "Next"
9. Verify error message about Card Number
10. Fill Card Number
11. Click "Next"
12. **Step 3**: Click "Complete Order"
13. Verify form validation runs before API call
14. **VERIFY**: No API call is made if validation fails

**Expected Results**:
- ✅ Validation errors are displayed clearly
- ✅ User cannot proceed to next step with invalid data
- ✅ No API calls are made until all validation passes
- ✅ Error messages are user-friendly

---

## Test Case 3: API Error Handling
**Objective**: Verify graceful error handling when API fails

**Test Steps**:
1. Fill checkout form with valid data
2. Navigate to step 3
3. **Simulate API error** (disable network or use invalid Zuora credentials)
4. Click "Complete Order"
5. Verify error toast/message appears
6. Verify cart is NOT cleared
7. Verify user stays on checkout page
8. Verify form data is preserved
9. Verify user can retry

**Expected Results**:
- ✅ Error message is displayed clearly
- ✅ Cart is preserved (not cleared on error)
- ✅ User can retry without losing data
- ✅ Error message includes actionable information

---

## Test Case 4: Step Navigation - API Not Called on Next
**Objective**: Verify API is only called on Complete Order, not on Next

**Test Steps**:
1. Open browser DevTools Network tab
2. Navigate to checkout with plan in cart
3. Fill Step 1 fields
4. Click "Next"
5. **VERIFY**: No API calls in network tab
6. Fill Step 2 fields
7. Click "Next"
8. **VERIFY**: No API calls in network tab
9. On Step 3, click "Complete Order"
10. **VERIFY**: ONLY ONE API call to `/api/zuora/sign-up` appears
11. Verify API call includes correct payload structure

**Expected Results**:
- ✅ No API calls on "Next" button clicks
- ✅ Only one API call when "Complete Order" is clicked
- ✅ API call happens only on step 3
- ✅ Console shows no warnings about onSubmit being called on wrong step

---

## Test Case 5: Empty Cart Handling
**Objective**: Verify proper handling when navigating to checkout with empty cart

**Test Steps**:
1. Clear cart (or start fresh)
2. Navigate directly to `/checkout`
3. Verify empty cart message appears
4. Verify "Browse Plans" button redirects to `/subscribe`
5. Verify no API calls are attempted

**Expected Results**:
- ✅ Empty cart state is detected
- ✅ User is redirected appropriately
- ✅ No API calls are made

---

## Test Case 6: Billing Address Toggle
**Objective**: Verify billing address option works correctly

**Test Steps**:
1. Navigate to checkout with plan in cart
2. Fill Step 1 with account address
3. Click "Next"
4. On Step 2, verify "Use different billing address" toggle exists
5. Toggle to "Use different billing address"
6. Verify billing address fields appear
7. Fill billing address differently from account address
8. Complete checkout
9. Verify billing address is used in API call
10. Toggle back to "Same as account"
11. Verify billing address fields disappear
12. Complete checkout
13. Verify account address is used for billing

**Expected Results**:
- ✅ Toggle works correctly
- ✅ Billing address is included in API call when different
- ✅ Account address is used when toggle is off

---

## Test Case 7: Cart Persistence on Error
**Objective**: Verify cart is preserved when checkout fails

**Test Steps**:
1. Add plan to cart
2. Navigate to checkout
3. Fill form incorrectly (or simulate error)
4. Click "Complete Order"
5. Verify error occurs
6. Verify cart still has items
7. Fix error
8. Retry checkout
9. Verify checkout completes successfully

**Expected Results**:
- ✅ Cart is preserved on error
- ✅ User can retry without losing cart items

---

## Test Case 8: Multiple Plans in Cart
**Objective**: Verify checkout works with multiple plans

**Test Steps**:
1. Add "Delivery+" plan to cart
2. Add another plan to cart (if available)
3. Navigate to checkout
4. Complete checkout process
5. Verify all plans are included in subscription creation
6. Verify API payload includes all productRatePlanIds

**Expected Results**:
- ✅ All cart items are included in API call
- ✅ All plans are subscribed correctly

---

## Test Case 9: Cardholder Name Auto-Population
**Objective**: Verify cardholder name auto-populates from account info

**Test Steps**:
1. Navigate to checkout
2. Fill Step 1:
   - First Name: `Jane`
   - Last Name: `Smith`
3. Click "Next"
4. **Step 2**: Verify Cardholder Name field is auto-populated with "Jane Smith"
5. Verify you can still edit it manually
6. Complete checkout
7. Verify cardholder name is sent correctly to API

**Expected Results**:
- ✅ Cardholder name auto-populates on Step 2
- ✅ Auto-population only happens if field is empty
- ✅ User can edit auto-populated value

---

## Test Case 10: Loading States
**Objective**: Verify proper loading states during checkout

**Test Steps**:
1. Fill checkout form completely
2. Click "Complete Order"
3. Verify button shows "Processing..." with spinner
4. Verify button is disabled during processing
5. Verify form fields are disabled during processing
6. Verify user cannot navigate away during processing

**Expected Results**:
- ✅ Loading state is clear and visible
- ✅ User cannot submit multiple times
- ✅ UI is properly disabled during API call

---

## Manual Test Execution Checklist

### Pre-Test Setup
- [ ] Zuora API credentials are configured in backend
- [ ] Server is running on expected port
- [ ] Frontend is running
- [ ] Browser DevTools Network tab is open
- [ ] Browser console is open

### Test Data
- **Name**: Random (e.g., "John Doe", "Jane Smith")
- **Plan**: "Delivery+" (or any available plan)
- **Card**: 4111 1111 1111 1111
- **CVV**: 123
- **Email**: Valid email format (e.g., test@example.com)

### Execution Order
1. Run Test Case 5 (Empty Cart) - Quick check
2. Run Test Case 1 (Happy Path) - Core functionality
3. Run Test Case 4 (Step Navigation) - Verify no premature API calls
4. Run Test Case 2 (Validation) - Verify form validation
5. Run Test Case 9 (Auto-population) - Verify UX feature
6. Run Test Case 6 (Billing Address) - Verify toggle works
7. Run Test Case 10 (Loading States) - Verify UX during processing

### Post-Test Verification
- [ ] Check Zuora dashboard/API to verify account was created
- [ ] Verify subscription is active
- [ ] Verify payment method was added
- [ ] Verify invoice was generated (if applicable)
- [ ] Check server logs for any errors
- [ ] Check browser console for any errors

---

## Success Criteria Summary

✅ API call happens ONLY when "Complete Order" button is clicked on step 3
✅ No preview API code remains in codebase
✅ All preview-related files/types removed
✅ SignUp API works correctly
✅ Comprehensive error handling with user-friendly messages
✅ All test cases pass
✅ Subscription creation succeeds with test data
✅ No errors in console or server logs

