import React from "react";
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
import { Button } from "@/components/ui/button";
import { Pause, XCircle, ArrowLeft } from "lucide-react";

interface CancelWithPauseOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPauseSubscription: () => void;
  onCancelSubscription: () => void;
  onGoBack?: () => void;
}

export function CancelWithPauseOfferModal({
  isOpen,
  onClose,
  onPauseSubscription,
  onCancelSubscription,
  onGoBack,
}: CancelWithPauseOfferModalProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Pause className="h-16 w-16 text-blue-500" />
          </div>
          <AlertDialogTitle className="text-xl font-semibold text-blue-700">
            Pause Instead of Canceling?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-center mt-2">
            <p className="text-lg font-medium text-gray-900">
              You can pause your subscription temporarily instead of canceling it permanently.
            </p>
            <p className="text-sm text-gray-600 mt-2">
              Pausing allows you to resume later without losing your account settings.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="space-y-3 mt-6">
          <Button
            onClick={() => {
              onPauseSubscription();
              onClose();
            }}
            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Pause className="h-5 w-5 mr-2" />
            Yes, Pause My Subscription
          </Button>
          <p className="text-sm text-gray-600 text-center">
            Temporarily pause your subscription. You can resume anytime.
          </p>
          
          <Button
            onClick={() => {
              onCancelSubscription();
              onClose();
            }}
            variant="destructive"
            className="w-full h-12"
          >
            <XCircle className="h-5 w-5 mr-2" />
            No, Cancel Permanently
          </Button>
          <p className="text-sm text-gray-600 text-center">
            Cancel your subscription permanently. This action cannot be undone.
          </p>
        </div>

        <AlertDialogFooter className="justify-center mt-6">
          {onGoBack && (
            <Button
              variant="ghost"
              onClick={onGoBack}
              className="mr-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          )}
          <AlertDialogCancel onClick={onClose}>
            Close
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
