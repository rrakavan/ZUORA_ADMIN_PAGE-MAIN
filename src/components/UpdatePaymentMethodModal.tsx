import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { zuoraApiClient } from "@/services/apiClient";
import { ZuoraPaymentMethod } from "@/types/zuora";
import { SuccessModal } from "@/components/SuccessModal";

const updatePaymentMethodSchema = z.object({
  expirationMonth: z.number().min(1).max(12),
  expirationYear: z.number().min(new Date().getFullYear()),
});

type UpdatePaymentMethodFormData = z.infer<typeof updatePaymentMethodSchema>;

interface UpdatePaymentMethodModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentMethod: ZuoraPaymentMethod;
  onSuccess: () => void;
}


const monthOptions = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: String(i + 1).padStart(2, '0'),
}));

const yearOptions = Array.from({ length: 10 }, (_, i) => {
  const year = new Date().getFullYear() + i;
  return { value: year, label: year.toString() };
});

export function UpdatePaymentMethodModal({
  isOpen,
  onClose,
  paymentMethod,
  onSuccess,
}: UpdatePaymentMethodModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const { toast } = useToast();

  const form = useForm<UpdatePaymentMethodFormData>({
    resolver: zodResolver(updatePaymentMethodSchema),
    defaultValues: {
      expirationMonth: paymentMethod.creditCardExpirationMonth || 1,
      expirationYear: paymentMethod.creditCardExpirationYear || new Date().getFullYear(),
    },
  });

  const onSubmit = async (values: UpdatePaymentMethodFormData) => {
    setIsSubmitting(true);
    try {
      const updateData = {
        expirationMonth: values.expirationMonth,
        expirationYear: values.expirationYear,
      };

      await zuoraApiClient.updatePaymentMethod(paymentMethod.id || paymentMethod.Id!, updateData);

      setShowSuccess(true);
      onClose(); // Close update modal
      onSuccess(); // Refresh data
    } catch (error: any) {
      console.error("Error updating payment method:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update payment method. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Update Payment Method</DialogTitle>
          <DialogDescription>
            Update payment method details.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Card Number: {paymentMethod.creditCardNumber ? `•••• ${paymentMethod.creditCardNumber.slice(-4)}` : '•••• •••• •••• ••••'}
              </p>
              <p className="text-sm text-muted-foreground">
                Cardholder: {paymentMethod.creditCardType || paymentMethod.paymentMethodType || 'N/A'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="expirationMonth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expiration Month</FormLabel>
                    <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value.toString()}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="MM" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {monthOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                            {option.label}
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
                name="expirationYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expiration Year</FormLabel>
                    <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value.toString()}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="YYYY" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {yearOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Updating..." : "Update Payment Method"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
    
    <SuccessModal
      isOpen={showSuccess}
      onClose={() => setShowSuccess(false)}
      title="Payment Method Updated"
      description="Your payment method has been successfully updated."
    />
  </>
  );
}
