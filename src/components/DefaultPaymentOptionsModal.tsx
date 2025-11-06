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
import { CreditCard, XCircle, CheckCircle, ArrowLeft, RefreshCw } from "lucide-react";

interface DefaultPaymentOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPaymentMethod: () => void;
  onCancelSubscription: () => void;
  onKeepPaymentMethod: () => void;
  onSetOtherAsDefault?: () => void;
  hasOtherPaymentMethods?: boolean;
  onGoBack?: () => void;
}

export function DefaultPaymentOptionsModal({
  isOpen,
  onClose,
  onAddPaymentMethod,
  onCancelSubscription,
  onKeepPaymentMethod,
  onSetOtherAsDefault,
  hasOtherPaymentMethods = false,
  onGoBack,
}: DefaultPaymentOptionsModalProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CreditCard className="h-16 w-16 text-orange-500" />
          </div>
          <AlertDialogTitle className="text-xl font-semibold text-orange-700">
            Cannot Delete Default Payment Method
          </AlertDialogTitle>
          <AlertDialogDescription className="text-center mt-2">
            <p className="text-lg font-medium text-gray-900">
              This payment method is currently set as default. Choose an option below:
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="space-y-3 mt-6">
          <Button
            onClick={() => {
              onAddPaymentMethod();
              onClose();
            }}
            className="w-full h-12 bg-green-600 hover:bg-green-700 text-white"
          >
            <CreditCard className="h-5 w-5 mr-2" />
            Add New Payment Method
          </Button>
          <p className="text-sm text-gray-600 text-center">
            Add a new payment method and set it as default, then you can delete this one.
          </p>
          
          {hasOtherPaymentMethods && onSetOtherAsDefault && (
            <>
              <Button
                onClick={() => {
                  onSetOtherAsDefault();
                  onClose();
                }}
                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <RefreshCw className="h-5 w-5 mr-2" />
                Set Another Payment Method as Default
              </Button>
              <p className="text-sm text-gray-600 text-center">
                Choose from your existing payment methods to set as default.
              </p>
            </>
          )}
          
          <Button
            onClick={() => {
              onCancelSubscription();
              onClose();
            }}
            variant="destructive"
            className="w-full h-12"
          >
            <XCircle className="h-5 w-5 mr-2" />
            Cancel Subscription
          </Button>
          <p className="text-sm text-gray-600 text-center">
            Cancel your subscription. We'll offer to pause instead of canceling permanently.
          </p>
          
          <Button
            onClick={() => {
              onKeepPaymentMethod();
              onClose();
            }}
            variant="outline"
            className="w-full h-12"
          >
            <CheckCircle className="h-5 w-5 mr-2" />
            Keep Current Payment Method
          </Button>
          <p className="text-sm text-gray-600 text-center">
            No changes will be made. Keep using this payment method.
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
