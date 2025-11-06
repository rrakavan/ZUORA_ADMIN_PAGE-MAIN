import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { getCountryCode } from "@/utils/countryCodes";
import { 
  detectCardType, 
  formatDate, 
  getAccountIdentifier, 
  getCurrencyFromCart 
} from "@/utils/checkoutHelpers";
import { 
  DEFAULT_CURRENCY, 
  CHECKOUT_STEPS, 
  CHECKOUT_STEP_NAMES,
  CHECKOUT_ERRORS,
  CHECKOUT_SUCCESS 
} from "@/constants/checkout";
import { AccountInfoForm } from "@/components/forms/AccountInfoForm";
import { PaymentMethodForm } from "@/components/forms/PaymentMethodForm";
import { GlobalHeader } from "@/components/GlobalHeader";
import { zuoraApiClient } from "@/services/apiClient";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { SuccessModal } from "@/components/SuccessModal";

const checkoutSchema = z.object({
  name: z.string().optional(),
  // Currency removed from schema - it comes from cart items
  billToContact: z.object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    workEmail: z.string().email("Valid email is required"),
    personalEmail: z.string().email("Valid email is required").optional().or(z.literal("")),
    address1: z.string().optional(),
    address2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().min(1, "Country is required"),
    phone: z.string().optional(),
  }),
  useDifferentBillingAddress: z.boolean().default(false),
  billingAddress: z.object({
    address1: z.string().optional(),
    address2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
  creditCard: z.object({
    cardNumber: z.string().refine((val) => {
      const cleaned = val.replace(/\s/g, '');
      return cleaned.length >= 13 && cleaned.length <= 19;
    }, "Card number must be between 13 and 19 digits"),
    cardHolderName: z.string().min(1, "Cardholder name is required"),
    expirationMonth: z.number().min(1).max(12),
    expirationYear: z.number().min(new Date().getFullYear()),
    securityCode: z.string().min(3, "Security code is required"),
  }),
  autoPay: z.boolean().default(true),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

// Use constants from checkout constants file
const STEPS = CHECKOUT_STEPS;

export default function Checkout() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { items: cartItems, clearCart } = useCart();
  const { login } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdAccountNumber, setCreatedAccountNumber] = useState<string>("");

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: "",
      // Currency removed - comes from cart items
      billToContact: {
        firstName: "",
        lastName: "",
        workEmail: "",
        personalEmail: "",
        address1: "",
        address2: "",
        city: "",
        state: "",
        postalCode: "",
        country: "",
        phone: "",
      },
      creditCard: {
        cardNumber: "",
        cardHolderName: "",
        expirationMonth: new Date().getMonth() + 1,
        expirationYear: new Date().getFullYear(),
        securityCode: "",
      },
      useDifferentBillingAddress: false,
      billingAddress: {
        address1: "",
        address2: "",
        city: "",
        state: "",
        postalCode: "",
        country: "",
      },
      autoPay: true,
    },
    mode: "onChange",
  });

  // Helper function to map field paths to user-friendly names
  const getFieldDisplayName = (fieldPath: string): string => {
    const fieldNameMap: Record<string, string> = {
      "billToContact.firstName": "First Name",
      "billToContact.lastName": "Last Name",
      "billToContact.workEmail": "Email",
      "billToContact.address1": "Address",
      "billToContact.city": "City",
      "billToContact.state": "State",
      "billToContact.postalCode": "Postal Code",
      "billToContact.country": "Country",
      "billToContact.phone": "Phone",
      "creditCard.cardNumber": "Card Number",
      "creditCard.cardHolderName": "Cardholder Name",
      "creditCard.expirationMonth": "Expiry Month",
      "creditCard.expirationYear": "Expiry Year",
      "creditCard.securityCode": "CVV",
    };
    return fieldNameMap[fieldPath] || fieldPath;
  };

  // Get fields to validate for current step
  const getFieldsForStep = (step: number): string[] => {
    switch (step) {
      case 1:
        return [
          "billToContact.firstName",
          "billToContact.lastName",
          "billToContact.workEmail",
        ];
      case 2:
        return [
          "creditCard.cardNumber",
          "creditCard.cardHolderName",
          "creditCard.expirationMonth",
          "creditCard.expirationYear",
          "creditCard.securityCode",
        ];
      default:
        return [];
    }
  };

  // Auto-populate cardholder name when step 2 loads
  useEffect(() => {
    if (currentStep === 2) {
      const firstName = form.watch("billToContact.firstName");
      const lastName = form.watch("billToContact.lastName");
      const cardHolderName = form.watch("creditCard.cardHolderName");
      
      // Only populate if cardholder name is empty and we have firstName and lastName
      if (!cardHolderName && firstName && lastName) {
        form.setValue("creditCard.cardHolderName", `${firstName} ${lastName}`);
      }
    }
  }, [currentStep, form]);

  const handleNext = async () => {
    // Get fields to validate for current step only
    const fieldsToValidate = getFieldsForStep(currentStep);
    
    // Validate each field individually to ensure proper error detection
    const validationResults = await Promise.all(
      fieldsToValidate.map(field => form.trigger(field as any))
    );
    
    // Check if all validations passed
    const isStepValid = validationResults.every(result => result === true);
    
    if (isStepValid) {
      if (currentStep < STEPS.length) {
        setCurrentStep(currentStep + 1);
      }
    } else {
      // Wait a tick for form state to update
      await new Promise(resolve => setTimeout(resolve, 0));
      
      // Get validation errors for current step fields
      const errors = form.formState.errors;
      const missingFields: string[] = [];
      
      fieldsToValidate.forEach((fieldPath) => {
        const fieldError = getNestedError(errors, fieldPath);
        if (fieldError && fieldError.message) {
          missingFields.push(getFieldDisplayName(fieldPath));
        }
      });
      
      // If no errors found but validation failed, check form values directly
      if (missingFields.length === 0) {
        fieldsToValidate.forEach((fieldPath) => {
          const value = getNestedValue(form.getValues(), fieldPath);
          // Check if field is empty or invalid based on field type
          let isEmpty = false;
          
          if (value === undefined || value === null) {
            isEmpty = true;
          } else if (typeof value === 'string') {
            isEmpty = value.trim() === '';
          } else if (typeof value === 'number') {
            // For expiration month, valid range is 1-12
            // For expiration year, should be >= current year
            if (fieldPath === 'creditCard.expirationMonth') {
              isEmpty = isNaN(value) || value < 1 || value > 12;
            } else if (fieldPath === 'creditCard.expirationYear') {
              isEmpty = isNaN(value) || value < new Date().getFullYear();
            } else {
              isEmpty = isNaN(value) || value <= 0;
            }
          }
          
          if (isEmpty) {
            missingFields.push(getFieldDisplayName(fieldPath));
          }
        });
      }
      
      // Build detailed error message
      let errorMessage = "Please fill in all required fields";
      if (missingFields.length > 0) {
        errorMessage = `Please fill in the following required fields: ${missingFields.join(", ")}`;
      }
      
      toast({
        title: "Validation Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  // Helper function to get nested error from form errors
  const getNestedError = (errors: any, path: string): any => {
    const parts = path.split(".");
    let current = errors;
    for (const part of parts) {
      if (current?.[part]) {
        current = current[part];
      } else {
        return null;
      }
    }
    return current;
  };

  // Helper function to get nested value from form values
  const getNestedValue = (values: any, path: string): any => {
    const parts = path.split(".");
    let current = values;
    for (const part of parts) {
      if (current?.[part] !== undefined) {
        current = current[part];
      } else {
        return undefined;
      }
    }
    return current;
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleCompleteOrder = async () => {
    // Explicit step check - only allow on step 3
    if (currentStep !== 3) {
      console.warn('⚠️  Cannot complete order: not on step 3. Current step:', currentStep);
      return;
    }

    if (isSubmitting) {
      console.warn('⚠️  Cannot complete order: already submitting');
      return;
    }

    if (cartItems.length === 0) {
      toast({
        title: "Error",
        description: "Your cart is empty. Please add a plan first.",
        variant: "destructive",
      });
      navigate("/subscribe");
      return;
    }

    // Manual validation of all form fields
    console.log('🔍 Validating all form fields before order completion...');
    const validationResult = await form.trigger();
    
    if (!validationResult) {
      console.warn('⚠️  Form validation failed');
      toast({
        title: "Validation Error",
        description: CHECKOUT_ERRORS.VALIDATION_FAILED,
        variant: "destructive",
      });
      return;
    }

    // Final check - ensure still on step 3
    if (currentStep !== CHECKOUT_STEP_NAMES.REVIEW_CONFIRM) {
      console.error('❌ Cannot complete order: step changed during validation');
      return;
    }

    // Get form values and call onSubmit directly
    const formValues = form.getValues();
    console.log('✅ Validation passed. Calling onSubmit...');
    await onSubmit(formValues);
  };

  const onSubmit = async (data: CheckoutFormData) => {
    // CRITICAL: Only allow API call when on step 3 (Complete Order button)
    // Add multiple guards to prevent any possibility of premature execution
    console.log('🔍 onSubmit called. Current step:', currentStep, 'isSubmitting:', isSubmitting);
    
    if (currentStep !== 3) {
      console.warn('⚠️  onSubmit blocked: Not on step 3. Current step:', currentStep);
      return;
    }
    
    if (isSubmitting) {
      console.warn('⚠️  onSubmit blocked: Already submitting');
      return;
    }

    if (cartItems.length === 0) {
      toast({
        title: "Error",
        description: "Your cart is empty. Please add a plan first.",
        variant: "destructive",
      });
      navigate("/subscribe");
      return;
    }

    // Additional guard: Verify we're still on step 3 before proceeding
    if (currentStep !== 3) {
      console.error('❌ onSubmit execution blocked: Step changed during validation');
      return;
    }

    // Validate all required fields before API call
    console.log('🔍 Validating all form fields...');
    const validationResult = await form.trigger();
    if (!validationResult) {
      console.warn('⚠️  Form validation failed');
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields correctly.",
        variant: "destructive",
      });
      return;
    }
    
    // Final guard: Ensure we're still on step 3 after validation
    if (currentStep !== 3) {
      console.error('❌ onSubmit execution blocked: Step changed after validation');
      return;
    }

    console.log('✅ All guards passed. Starting API call...');
    setIsSubmitting(true);

    try {
      // Get currency from cart items using utility function
      const currency = getCurrencyFromCart(cartItems, DEFAULT_CURRENCY);
      console.log('💰 Using currency from cart:', currency);

      // Convert country name to ISO code
      const countryCode = data.billToContact.country 
        ? getCountryCode(data.billToContact.country) || data.billToContact.country 
        : undefined;

      if (countryCode) {
        console.log('🌍 Country conversion:', {
          input: data.billToContact.country,
          code: countryCode,
        });
      }

      // Build minimal billToContactData - only firstName, lastName, country
      const billToContactData = {
        firstName: data.billToContact.firstName,
        lastName: data.billToContact.lastName,
        ...(countryCode && { country: countryCode }),
      };

      // Sequential flow: Account → Payment Method → Order → Bill Run → Payment
      console.log('📤 Starting sequential checkout flow...');

      // Step 1: Create Account
      console.log('📋 Step 1/5: Creating account...');
      const accountResponse = await zuoraApiClient.createAccount({
        name: data.name?.trim() || `${data.billToContact.firstName} ${data.billToContact.lastName}`,
        currency: currency,
        billToContact: billToContactData,
        autoPay: false, // Don't set autoPay during account creation - we'll add payment method separately
        billCycleDay: 1,
      });

      if (!accountResponse.success) {
        throw new Error(accountResponse.error || CHECKOUT_ERRORS.ACCOUNT_CREATION_FAILED);
      }

      // Extract and validate account identifiers using utility function
      const accountIdentifiers = getAccountIdentifier(accountResponse);
      
      if (!accountIdentifiers.isValid) {
        throw new Error(CHECKOUT_ERRORS.ACCOUNT_NO_IDENTIFIER);
      }

      const { accountNumber, accountId } = accountIdentifiers;

      if (!accountNumber) {
        console.warn('⚠️  Warning: No accountNumber returned, will use accountId for payment method');
      }

      console.log('✅ Account created with identifiers:', {
        accountNumber: accountNumber || 'MISSING',
        accountId: accountId || 'MISSING',
        willUseForPaymentMethod: accountNumber ? 'accountNumber (accountKey)' : 'accountId',
      });

      // Step 2: Add Payment Method (if autoPay is enabled)
      let paymentMethodId: string | null = null;
      if (data.autoPay !== false) {
        console.log('📋 Step 2/5: Adding payment method...');
        
        // Ensure we have account identifier before creating payment method
        if (!accountNumber && !accountId) {
          throw new Error(CHECKOUT_ERRORS.PAYMENT_METHOD_NO_IDENTIFIER);
        }

        console.log('💳 Creating payment method with account identifier:', {
          accountNumber: accountNumber || 'NOT PROVIDED',
          accountId: accountId || 'NOT PROVIDED',
          willUse: accountNumber ? 'accountNumber (preferred)' : 'accountId (fallback)',
        });

        try {
          // Transform checkout form data to match admin portal payment method payload structure
          // This reuses the same working API method from AddPaymentMethodModal
          const paymentMethodData = {
            type: "CreditCard",
            accountKey: accountNumber, // Use accountNumber from account creation response
            cardHolderInfo: {
              cardHolderName: data.creditCard.cardHolderName,
            },
            cardNumber: data.creditCard.cardNumber.replace(/\s/g, ''), // Remove spaces
            expirationMonth: data.creditCard.expirationMonth,
            expirationYear: data.creditCard.expirationYear,
            cardType: detectCardType(data.creditCard.cardNumber), // Use utility function
            securityCode: data.creditCard.securityCode,
            makeDefault: true,
          };

          console.log('📤 Payment method payload (using admin portal API structure):', {
            type: paymentMethodData.type,
            accountKey: paymentMethodData.accountKey,
            cardType: paymentMethodData.cardType,
            hasCardHolderInfo: !!paymentMethodData.cardHolderInfo,
            cardNumberLength: paymentMethodData.cardNumber.length,
            expirationMonth: paymentMethodData.expirationMonth,
            expirationYear: paymentMethodData.expirationYear,
            makeDefault: paymentMethodData.makeDefault,
          });

          const paymentMethodResponse = await zuoraApiClient.createPaymentMethod(paymentMethodData);

          // The newer API response structure may differ - check for id field
          if (paymentMethodResponse.id || paymentMethodResponse.paymentMethodId) {
            paymentMethodId = paymentMethodResponse.id || paymentMethodResponse.paymentMethodId;
            console.log('✅ Payment method added:', {
              paymentMethodId,
              responseStructure: paymentMethodResponse.id ? 'v1 API (id)' : 'legacy (paymentMethodId)',
            });
          } else {
            console.warn('⚠️  Payment method creation response format unexpected:', paymentMethodResponse);
            // Still continue - payment method may have been created
          }
        } catch (pmError: any) {
          console.error('⚠️  Payment method creation failed:', pmError);
          // Continue without payment method - user can add it later
        }
      } else {
        console.log('⏭️  Step 2/5: Skipping payment method (autoPay is false)');
      }

      // Step 3: Create Order (this creates the subscription)
      console.log('📋 Step 3/5: Creating order (subscription)...');
      const orderResponse = await zuoraApiClient.createOrder({
        accountNumber,
        subscriptions: cartItems.map((item) => ({
          productRatePlanId: item.productRatePlanId,
        })),
        currency: currency, // From cart items, not form data
      });

      if (!orderResponse.success) {
        throw new Error(orderResponse.error || CHECKOUT_ERRORS.ORDER_CREATION_FAILED);
      }

      const subscriptionNumber = orderResponse.subscriptions?.[0]?.subscriptionNumber;
      const subscriptionId = orderResponse.subscriptions?.[0]?.id;
      const orderNumber = orderResponse.orderNumber;

      console.log('✅ Order created:', {
        orderNumber,
        subscriptionNumber,
        subscriptionId,
      });

      // Step 4: Create and Post Invoice (Bill Run) - Only for new subscription
      console.log('📋 Step 4/5: Creating bill run (invoice generation)...');
      const billRunResponse = await zuoraApiClient.createBillRun({
        accountId, // Prefer accountId for bill run filters
        accountNumber, // Fallback
        targetDate: formatDate(), // Use utility function
        subscriptionNumbers: subscriptionNumber ? [subscriptionNumber] : undefined,
        subscriptionIds: subscriptionId ? [subscriptionId] : undefined,
      });

      let invoiceIds: string[] = [];
      if (billRunResponse.success && billRunResponse.invoiceIds) {
        invoiceIds = billRunResponse.invoiceIds;
        console.log('✅ Bill run created:', {
          billRunId: billRunResponse.billRunId,
          invoiceIds,
        });
      } else {
        console.warn('⚠️  Bill run creation failed or no invoices generated:', billRunResponse.error);
        // Continue - invoice might be created later or already exists
      }

      // Step 5: Collect Payment (if autoPay is enabled and payment method exists)
      let paidAmount: number | null = null;
      if (data.autoPay !== false && paymentMethodId && invoiceIds.length > 0) {
        console.log('📋 Step 5/5: Creating payment run (collecting payment)...');
        try {
          const paymentRunResponse = await zuoraApiClient.createPaymentRun({
            accountId, // Prefer accountId for payment run data array
            accountNumber, // Fallback
            paymentMethodId,
            invoiceIds,
          });

          if (paymentRunResponse.success && paymentRunResponse.paidAmount) {
            paidAmount = paymentRunResponse.paidAmount;
            console.log('✅ Payment collected:', {
              paymentRunId: paymentRunResponse.paymentRunId,
              paidAmount,
            });
          } else {
            console.warn('⚠️  Payment run completed but no payment collected');
          }
        } catch (paymentError: any) {
          console.error('⚠️  Payment collection failed:', paymentError);
          // Don't fail the entire checkout - invoice is created, payment can be collected later
        }
      } else {
        console.log('⏭️  Step 5/5: Skipping payment collection (autoPay is false, no payment method, or no invoices)');
      }

      // Clear cart on success
      clearCart();

      // Set account number for success modal
      setCreatedAccountNumber(accountNumber);

      // Show success modal
      setShowSuccess(true);

      // Auto login with new account
      login(accountNumber);

      // Build success message
      let successDescription = `Account ${accountNumber} created successfully.`;
      if (subscriptionNumber) {
        successDescription += ` Subscription ${subscriptionNumber} is active.`;
      }
      if (paidAmount) {
        successDescription += ` Payment of ${paidAmount} collected.`;
      }

      toast({
        title: "Success!",
        description: successDescription,
      });
    } catch (error: any) {
      console.error("❌ Checkout error:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText,
      });
      
      // Preserve cart on error - do not clear it
      // User should be able to retry without losing their cart items
      
      let errorMessage = "Failed to complete checkout. Please try again.";
      
      if (error.response?.data) {
        const errorData = error.response.data;
        console.error("❌ Full error response data:", JSON.stringify(errorData, null, 2));
        
        errorMessage = errorData.error || errorData.message || errorMessage;
        
        // Extract Zuora error details if available
        if (errorData.details?.reasons && Array.isArray(errorData.details.reasons)) {
          const reason = errorData.details.reasons[0];
          if (reason.message) {
            errorMessage = reason.message;
            if (reason.code) {
              errorMessage = `[${reason.code}] ${errorMessage}`;
            }
            // Add field path if available for better debugging
            if (reason.fieldPath) {
              errorMessage = `${errorMessage} (Field: ${reason.fieldPath})`;
            }
          }
        } else if (errorData.reasons && Array.isArray(errorData.reasons)) {
          // Handle direct reasons array
          const reason = errorData.reasons[0];
          if (reason.message) {
            errorMessage = reason.message;
            if (reason.code) {
              errorMessage = `[${reason.code}] ${errorMessage}`;
            }
            if (reason.fieldPath) {
              errorMessage = `${errorMessage} (Field: ${reason.fieldPath})`;
            }
          }
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      console.error("❌ Final error message to display:", errorMessage);
      
      // Provide helpful error message based on which step failed
      let stepContext = "";
      if (error.message?.includes("account")) {
        stepContext = " Account creation failed.";
      } else if (error.message?.includes("payment method") || error.message?.includes("payment")) {
        stepContext = " Payment method creation failed, but account was created. You can add a payment method later.";
      } else if (error.message?.includes("order") || error.message?.includes("subscription")) {
        stepContext = " Order creation failed. Account was created but subscription was not added.";
      } else if (error.message?.includes("bill") || error.message?.includes("invoice")) {
        stepContext = " Invoice generation failed. Account and subscription were created successfully.";
      }
      
      toast({
        title: "Checkout Failed",
        description: errorMessage + stepContext,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    navigate("/dashboard");
  };

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto py-8 space-y-6 animate-fade-in">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <h3 className="text-lg font-semibold mb-2">Your cart is empty</h3>
              <p className="text-muted-foreground mb-4">
                Please select a plan before checking out.
              </p>
              <Button onClick={() => navigate("/subscribe")}>
                Browse Plans
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <GlobalHeader />
      <div className="container mx-auto py-8 space-y-6 animate-fade-in max-w-4xl pt-24">
      <div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/subscribe")}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
        <p className="text-muted-foreground mt-1">
          Complete your subscription signup
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {STEPS.map((step, index) => (
          <div key={step.id} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                  currentStep >= step.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {currentStep > step.id ? "✓" : step.id}
              </div>
              <span
                className={`text-sm mt-2 ${
                  currentStep >= step.id ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {step.title}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={`flex-1 h-1 mx-2 ${
                  currentStep > step.id ? "bg-primary" : "bg-muted"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      <Form {...form}>
        {/* Removed form element to prevent automatic submission - using div instead */}
        <div className="space-y-6">
          {/* Step 1: Account Information */}
          {currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>
                  Enter your personal information for account setup
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AccountInfoForm form={form} />
                <div className="mt-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account Name (Optional)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Company or personal name"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Payment Method */}
          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
                <CardDescription>
                  Enter your payment information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PaymentMethodForm form={form} />
              </CardContent>
            </Card>
          )}

          {/* Step 3: Review & Confirm */}
          {currentStep === 3 && (
            <Card>
              <CardHeader>
                <CardTitle>Review Your Information</CardTitle>
                <CardDescription>
                  Please review your details before submitting
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Account Name</p>
                  <p>{form.watch("name") || `${form.watch("billToContact.firstName")} ${form.watch("billToContact.lastName")}`}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Email</p>
                  <p>{form.watch("billToContact.workEmail")}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Card</p>
                  <p>**** **** **** {form.watch("creditCard.cardNumber")?.replace(/\s/g, '').slice(-4) || "****"}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1 || isSubmitting}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>

            {currentStep < STEPS.length ? (
              <Button type="button" onClick={handleNext} disabled={isSubmitting}>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleCompleteOrder} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Complete Order"
                )}
              </Button>
            )}
          </div>
        </div>
      </Form>

      <SuccessModal
        isOpen={showSuccess}
        onClose={handleSuccessClose}
        title="Subscription Created Successfully!"
        description={`Your account ${createdAccountNumber} has been created and your subscription is now active.`}
      />
      </div>
    </>
  );
}

