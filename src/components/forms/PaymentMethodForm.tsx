import { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useEffect } from "react";

interface PaymentMethodFormProps {
  form: UseFormReturn<any>;
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 20 }, (_, i) => CURRENT_YEAR + i);

export function PaymentMethodForm({ form }: PaymentMethodFormProps) {
  const formatCardNumber = (value: string) => {
    const cleaned = value.replace(/\s/g, '');
    const groups = cleaned.match(/.{1,4}/g) || [];
    return groups.join(' ').substring(0, 19); // Max 16 digits + 3 spaces
  };

  const useDifferentBillingAddress = form.watch("useDifferentBillingAddress");

  // Copy account address to billing address when toggle is off
  useEffect(() => {
    if (!useDifferentBillingAddress) {
      const billToContact = form.watch("billToContact");
      form.setValue("billingAddress", {
        address1: billToContact.address1 || "",
        address2: billToContact.address2 || "",
        city: billToContact.city || "",
        state: billToContact.state || "",
        postalCode: billToContact.postalCode || "",
        country: billToContact.country || "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useDifferentBillingAddress, form.watch("billToContact")]);

  return (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name="creditCard.cardHolderName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Cardholder Name *</FormLabel>
            <FormControl>
              <Input placeholder="Ronnie Coleman" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="creditCard.cardNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Card Number *</FormLabel>
            <FormControl>
              <Input
                placeholder="1234 5678 9012 3456"
                maxLength={19}
                {...field}
                onChange={(e) => {
                  const formatted = formatCardNumber(e.target.value);
                  field.onChange(formatted);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <FormField
          control={form.control}
          name="creditCard.expirationMonth"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Expiry Month *</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(parseInt(value))}
                value={field.value?.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {MONTHS.map((month) => (
                    <SelectItem key={month} value={month.toString()}>
                      {month.toString().padStart(2, '0')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="creditCard.expirationYear"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Expiry Year *</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(parseInt(value))}
                value={field.value?.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {YEARS.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="creditCard.securityCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>CVV *</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  placeholder="123"
                  maxLength={4}
                  {...field}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    field.onChange(value);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Billing Address Toggle */}
      <div className="pt-4 border-t">
        <FormField
          control={form.control}
          name="useDifferentBillingAddress"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Billing Address</FormLabel>
                <div className="text-sm text-muted-foreground">
                  {field.value 
                    ? "Enter a different billing address" 
                    : "Same as account address"}
                </div>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        {/* Billing Address Fields - Only show if useDifferentBillingAddress is true */}
        {useDifferentBillingAddress && (
          <div className="mt-4 space-y-4">
            <h4 className="text-sm font-medium">Billing Address</h4>
            <FormField
              control={form.control}
              name="billingAddress.address1"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Input placeholder="123 Main St" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="billingAddress.address2"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address Line 2 (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Apartment, suite, etc." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="billingAddress.city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input placeholder="San Francisco" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="billingAddress.state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>State</FormLabel>
                    <FormControl>
                      <Input placeholder="CA" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="billingAddress.postalCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Postal Code</FormLabel>
                    <FormControl>
                      <Input placeholder="94102" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="billingAddress.country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country</FormLabel>
                    <FormControl>
                      <Input placeholder="United States" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


