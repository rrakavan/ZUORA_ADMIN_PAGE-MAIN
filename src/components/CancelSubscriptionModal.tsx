import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { zuoraApiClient } from "@/services/apiClient";
import { Button } from "@/components/ui/button";
import { PauseSubscriptionModal } from "@/components/PauseSubscriptionModal";
import { SuccessModal } from "@/components/SuccessModal";

interface CancelSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscriptionId: string;
  subscriptionNumber: string;
  accountNumber: string; // NEW
  onSuccess: () => void;
}

export function CancelSubscriptionModal({
  isOpen,
  onClose,
  subscriptionId,
  subscriptionNumber,
  accountNumber,
  onSuccess,
}: CancelSubscriptionModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isPauseOpen, setIsPauseOpen] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const { toast } = useToast();

  const handleCancel = async () => {
    if (!isConfirmed) {
      toast({
        title: "Confirmation Required",
        description: "Please confirm that you understand this action is immediate.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await zuoraApiClient.cancelSubscription(subscriptionId, {});

      // Show success modal instead of toast
      setShowSuccessModal(true);
      
      // Close the cancel modal
      handleClose();
      
      // Refresh app data
      onSuccess();
    } catch (error: any) {
      console.error("Error canceling subscription:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to cancel subscription. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsConfirmed(false);
    onClose();
  };

  const handlePause = () => {
    setIsPauseOpen(true);
  };

  return (
    <>
    <AlertDialog open={isOpen} onOpenChange={handleClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel Subscription</AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p>
              Are you sure you want to cancel subscription <strong>{subscriptionNumber}</strong>?
            </p>
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <p className="text-sm text-destructive font-medium">
                ⚠️ Warning: This action is immediate and cannot be undone.
              </p>
              <ul className="text-sm text-destructive/80 mt-2 space-y-1">
                <li>• Your subscription will be cancelled immediately</li>
                <li>• You will lose access to all services</li>
                <li>• Any unused credits or prepaid amounts may be forfeited</li>
                <li>• You may be charged for any outstanding usage</li>
              </ul>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="confirm-cancel"
                checked={isConfirmed}
                onCheckedChange={(checked) => setIsConfirmed(checked as boolean)}
              />
              <label
                htmlFor="confirm-cancel"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                I understand this action is immediate and cannot be undone
              </label>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleClose}>Keep</AlertDialogCancel>
          <Button variant="outline" onClick={handlePause}>Pause</Button>
          <AlertDialogAction
            onClick={handleCancel}
            disabled={!isConfirmed || isSubmitting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isSubmitting ? "Cancelling..." : "Cancel"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {isPauseOpen && (
      <PauseSubscriptionModal
        isOpen={isPauseOpen}
        onClose={() => setIsPauseOpen(false)}
        subscriptionId={subscriptionId}
        subscriptionNumber={subscriptionNumber}
        accountNumber={accountNumber}
        onSuccess={() => {
          setIsPauseOpen(false);
          onSuccess();
        }}
      />
    )}
    
    <SuccessModal
      isOpen={showSuccessModal}
      onClose={() => setShowSuccessModal(false)}
      title="Subscription Cancelled"
      description={`Subscription ${subscriptionNumber} has been successfully cancelled.`}
    />
    </>
  );
}
