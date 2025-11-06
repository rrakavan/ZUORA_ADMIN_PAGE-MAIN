import React, { useState } from "react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreditCard, ArrowLeft } from "lucide-react";

interface PaymentMethod {
  id?: string;
  Id?: string;
  cardNumber?: string;
  cardType?: string;
  expirationMonth?: number;
  expirationYear?: number;
  isDefault?: boolean;
  defaultPaymentMethod?: boolean;
}

interface SetDefaultPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentMethods: PaymentMethod[];
  onSetDefault: (paymentMethodId: string) => void;
  onGoBack?: () => void;
}

export function SetDefaultPaymentModal({
  isOpen,
  onClose,
  paymentMethods,
  onSetDefault,
  onGoBack,
}: SetDefaultPaymentModalProps) {
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>("");
  
  const nonDefaultMethods = paymentMethods.filter(
    (method) => !method.isDefault && !method.defaultPaymentMethod
  );

  const handleSetDefault = () => {
    if (selectedPaymentMethodId) {
      onSetDefault(selectedPaymentMethodId);
      onClose();
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="sm:max-w-lg">
        <AlertDialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CreditCard className="h-16 w-16 text-blue-500" />
          </div>
          <AlertDialogTitle className="text-xl font-semibold text-blue-700">
            Set Default Payment Method
          </AlertDialogTitle>
          <AlertDialogDescription className="text-center mt-2">
            <p className="text-lg font-medium text-gray-900">
              Choose which payment method should be set as default:
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="mt-6">
          {nonDefaultMethods.length > 0 ? (
            <Select value={selectedPaymentMethodId} onValueChange={setSelectedPaymentMethodId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a payment method" />
              </SelectTrigger>
              <SelectContent>
                {nonDefaultMethods.map((method) => (
                  <SelectItem key={method.id || method.Id} value={method.id || method.Id!}>
                    {method.cardType || method.creditCardType} •••• {(method.cardNumber || '').slice(-4)} - 
                    Expires {method.expirationMonth?.toString().padStart(2, '0')}/{method.expirationYear}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="text-center py-8">
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No other payment methods available</p>
              <p className="text-sm text-gray-500 mt-2">
                Add a new payment method first to set it as default
              </p>
            </div>
          )}
        </div>

        <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:justify-between mt-6">
          {onGoBack && (
            <Button
              variant="ghost"
              onClick={onGoBack}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          )}
          <div className="flex gap-2">
            <AlertDialogCancel onClick={onClose}>
              Cancel
            </AlertDialogCancel>
            <Button
              onClick={handleSetDefault}
              disabled={!selectedPaymentMethodId}
            >
              Set as Default
            </Button>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
