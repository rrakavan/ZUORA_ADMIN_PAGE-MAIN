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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { zuoraApiClient } from "@/services/apiClient";
import { PauseSubscriptionRequest } from "@/types/zuora";
import { SuccessModal } from "@/components/SuccessModal";
import { logger } from "@/lib/logger";

const pauseSchema = z.object({
  pause_at: z.enum(["invoice_period_end", "specific_date"]),
  pause_date: z.string().optional(),
  pause_interval: z.enum(["day", "week", "month", "year"]),
  pause_interval_count: z.number().min(1, "Must be at least 1"),
});

type PauseFormData = z.infer<typeof pauseSchema>;

interface PauseSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscriptionId: string;
  subscriptionNumber: string;
  accountNumber: string; // NEW
  onSuccess: () => void;
}

const intervalOptions = [
  { value: "day", label: "Day(s)" },
  { value: "week", label: "Week(s)" },
  { value: "month", label: "Month(s)" },
  { value: "year", label: "Year(s)" },
];

export function PauseSubscriptionModal({
  isOpen,
  onClose,
  subscriptionId,
  subscriptionNumber,
  accountNumber,
  onSuccess,
}: PauseSubscriptionModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const { toast } = useToast();

  const form = useForm<PauseFormData>({
    resolver: zodResolver(pauseSchema),
    defaultValues: {
      pause_at: "invoice_period_end",
      pause_interval: "month",
      pause_interval_count: 1,
    },
  });

  const onSubmit = async (values: PauseFormData) => {
    setIsSubmitting(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Check if user selected today's date for immediate suspension
      const isImmediateSuspension = values.pause_at === "specific_date" && values.pause_date === today;
      
      if (isImmediateSuspension) {
        // Use Orders API for immediate suspension
        logger.info('Using Orders API for immediate suspension');
        await zuoraApiClient.suspendSubscriptionImmediate(accountNumber, subscriptionNumber);
      } else {
        // Use existing pause logic for scheduled pauses
        const pauseData: PauseSubscriptionRequest = {
          pause_interval: values.pause_interval,
          pause_interval_count: values.pause_interval_count,
        };

        if (values.pause_at === "invoice_period_end") {
          pauseData.pause_at = "invoice_period_end";
        } else if (values.pause_date) {
          pauseData.pause_date = values.pause_date;
        }

        await zuoraApiClient.pauseSubscription(subscriptionId, pauseData);
      }

      setShowSuccess(true);
      form.reset();
      onClose(); // Close pause modal
      onSuccess(); // Refresh data
    } catch (error: any) {
      logger.error("Error pausing subscription:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to pause subscription. Please try again.",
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
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Pause Subscription</DialogTitle>
          <DialogDescription>
            Pause subscription {subscriptionNumber} for a specified duration.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="pause_at"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>When to pause</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-1"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="invoice_period_end" id="invoice_period_end" />
                        <label htmlFor="invoice_period_end" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                          End of current billing period
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="specific_date" id="specific_date" />
                        <label htmlFor="specific_date" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                          Specific date
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch("pause_at") === "specific_date" && (
              <FormField
                control={form.control}
                name="pause_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pause Date</FormLabel>
                    <FormControl>
                      <Input type="date" min={new Date().toISOString().split('T')[0]} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="pause_interval_count"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="pause_interval"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Interval</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select interval" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {intervalOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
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
                {isSubmitting ? "Pausing..." : "Pause Subscription"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
    
    <SuccessModal
      isOpen={showSuccess}
      onClose={() => setShowSuccess(false)}
      title="Subscription Paused"
      description={`Subscription ${subscriptionNumber} has been successfully paused.`}
    />
  </>
  );
}
