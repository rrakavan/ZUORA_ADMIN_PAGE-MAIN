import { CreditCard, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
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
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { zuoraApiClient } from "../services/apiClient";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { AddPaymentMethodModal } from "@/components/AddPaymentMethodModal";
import { UpdatePaymentMethodModal } from "@/components/UpdatePaymentMethodModal";
import { useToast } from "@/hooks/use-toast";
import { SuccessModal } from "@/components/SuccessModal";
import { DefaultPaymentOptionsModal } from "@/components/DefaultPaymentOptionsModal";
import { CancelWithPauseOfferModal } from "@/components/CancelWithPauseOfferModal";
import { PauseSubscriptionModal } from "@/components/PauseSubscriptionModal";
import { CancelSubscriptionModal } from "@/components/CancelSubscriptionModal";
import { SetDefaultPaymentModal } from "@/components/SetDefaultPaymentModal";

export default function Payment() {
  const { accountId } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<any>(null);
  const [showDefaultPaymentOptions, setShowDefaultPaymentOptions] = useState(false);
  const [showPauseOfferModal, setShowPauseOfferModal] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showSetDefaultModal, setShowSetDefaultModal] = useState(false);
  const [modalStack, setModalStack] = useState<string[]>([]);
  const { toast } = useToast();

  // Parse payment methods from v1 API response
  const parsePaymentMethods = (data: any) => {
    if (!data) return [];
    const methods: any[] = [];
    // Extract from all payment method types
    ['creditcard', 'ach', 'debitcard', 'creditcardreferencetransaction', 'paypal', 'sepa', 'betalingsservice', 'autogiro', 'bacs', 'becs', 'becsnz', 'pad'].forEach(type => {
      if (data[type] && Array.isArray(data[type])) {
        methods.push(...data[type]);
      }
    });
    return methods;
  };

  const { data: bootstrapData, isLoading, error, refetch } = useQuery({
    queryKey: ['bootstrap', accountId],
    queryFn: () => zuoraApiClient.getBootstrapData(accountId!),
    enabled: !!accountId,
  });

  const { data: allPaymentMethodsData, isLoading: isLoadingPMs, refetch: refetchPMs } = useQuery({
    queryKey: ['allPaymentMethods', accountId],
    queryFn: () => zuoraApiClient.getAllPaymentMethods(accountId!),
    enabled: !!accountId,
  });

  const handleUpdatePaymentMethod = (paymentMethod: any) => {
    setSelectedPaymentMethod(paymentMethod);
    setIsUpdateModalOpen(true);
  };

  const handleDeletePaymentMethod = (paymentMethod: any) => {
    setSelectedPaymentMethod(paymentMethod);
    
    // Proactively check if it's a default payment method
    if (paymentMethod.isDefault || paymentMethod.defaultPaymentMethod) {
      setShowDefaultPaymentOptions(true);
      setModalStack(['defaultOptions']);
    } else {
      setIsDeleteDialogOpen(true);
    }
  };

  // Helper functions for modal navigation
  const goBackToPreviousModal = () => {
    const previousModal = modalStack[modalStack.length - 2];
    setModalStack(prev => prev.slice(0, -1));
    
    // Close current modal and open previous
    if (previousModal === 'defaultOptions') {
      setShowPauseOfferModal(false);
      setShowSetDefaultModal(false);
      setShowDefaultPaymentOptions(true);
    }
  };

  const handleSetOtherAsDefault = () => {
    setShowSetDefaultModal(true);
    setModalStack(prev => [...prev, 'setDefault']);
  };

  const handleSetAsDefault = async (paymentMethod: any) => {
    try {
      await zuoraApiClient.setDefaultPaymentMethod(accountId!, paymentMethod.id, true);
      toast({
        title: "Success",
        description: "Payment method set as default successfully.",
      });
      refetchPMs();
      refetch(); // Also refetch bootstrap data to update account info
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.reasons?.[0]?.message || "Failed to set payment method as default.",
        variant: "destructive",
      });
    }
  };

  const handleSetDefaultPayment = async (paymentMethodId: string) => {
    try {
      // TODO: Implement API call to set payment method as default
      await zuoraApiClient.updatePaymentMethod(paymentMethodId, { makeDefault: true });
      toast({
        title: "Success",
        description: "Payment method set as default successfully.",
      });
      setShowSetDefaultModal(false);
      setModalStack([]);
      refetch();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to set payment method as default. Please try again.",
        variant: "destructive",
      });
    }
  };

  const confirmDeletePaymentMethod = async () => {
    if (!selectedPaymentMethod) return;
    
    try {
      await zuoraApiClient.deletePaymentMethod(selectedPaymentMethod.id || selectedPaymentMethod.Id!);
      setShowDeleteSuccess(true);
      refetch(); // Refresh data
    } catch (error: any) {
      console.error("Error deleting payment method:", error);
      
      const isDefaultError = error.message?.toLowerCase().includes('default') || 
                            error.response?.data?.isDefault === true;
      
      if (isDefaultError) {
        setShowDefaultPaymentOptions(true);
        return; // Don't show error toast
      }
      
      // For other errors, show the error toast
      toast({
        title: "Error",
        description: error.message || "Failed to delete payment method. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setSelectedPaymentMethod(null);
    }
  };

  if (isLoading || isLoadingPMs) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Error Loading Payment Methods</h1>
          <p className="text-muted-foreground mt-1">
            There was an error loading your payment data
          </p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <p className="text-destructive">{(error as Error).message}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!bootstrapData) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">No Payment Data</h1>
          <p className="text-muted-foreground mt-1">
            No payment data found
          </p>
        </div>
      </div>
    );
  }

  const { account } = bootstrapData;
  const allPaymentMethods = parsePaymentMethods(allPaymentMethodsData);
  const defaultPaymentMethodId = allPaymentMethodsData?.defaultPaymentMethodId;

  // Sort payment methods - default first
  const sortedPaymentMethods = [...allPaymentMethods].sort((a, b) => {
    const aIsDefault = a.id === defaultPaymentMethodId || a.isDefault;
    const bIsDefault = b.id === defaultPaymentMethodId || b.isDefault;
    
    if (aIsDefault && !bIsDefault) return -1;
    if (!aIsDefault && bIsDefault) return 1;
    return 0;
  });
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payment Methods</h1>
          <p className="text-muted-foreground mt-1">
            Manage your payment methods and billing information
          </p>
        </div>
        <Button className="gap-2" onClick={() => setIsAddModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Payment Method
        </Button>
      </div>

      {sortedPaymentMethods.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {sortedPaymentMethods.map((method) => {
            const isDefault = method.id === defaultPaymentMethodId || method.isDefault;
            
            return (
              <Card key={method.id} className="border-primary">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-lg bg-gradient-primary flex items-center justify-center">
                        <CreditCard className="h-6 w-6 text-primary-foreground" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">
                          {method.creditCardType || method.type || 'Payment Method'}
                        </CardTitle>
                        <CardDescription>
                          {method.cardNumber || method.bankAccountNumber ? 
                            `•••• ${(method.cardNumber || method.bankAccountNumber).slice(-4)}` : 
                            'Payment Method'}
                        </CardDescription>
                      </div>
                    </div>
                    {isDefault && <Badge variant="default" className="font-semibold">Default</Badge>}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {method.type && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Type</span>
                      <span className="font-medium">{method.type}</span>
                    </div>
                  )}
                  {method.creditCardType && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Brand</span>
                      <span className="font-medium">{method.creditCardType}</span>
                    </div>
                  )}
                  {(method.cardNumber || method.bankAccountNumber) && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Number</span>
                      <span className="font-medium">•••• {(method.cardNumber || method.bankAccountNumber).slice(-4)}</span>
                    </div>
                  )}
                  {(method.expirationMonth || method.expirationYear) && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Expiration</span>
                      <span className="font-medium">
                        {method.expirationMonth ? String(method.expirationMonth).padStart(2, '0') : 'MM'}/
                        {method.expirationYear || 'YYYY'}
                      </span>
                    </div>
                  )}
                  <div className="flex gap-2 pt-2 border-t">
                    {isDefault ? (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1"
                          onClick={() => handleUpdatePaymentMethod(method)}
                        >
                          Update Details
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDeletePaymentMethod(method)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button 
                          size="sm" 
                          className="flex-1"
                          onClick={() => handleSetAsDefault(method)}
                        >
                          Set as Default
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleUpdatePaymentMethod(method)}
                        >
                          Update
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDeletePaymentMethod(method)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Payment Methods</h3>
              <p className="text-muted-foreground mb-4">
                You haven't configured any payment methods yet.
              </p>
              <Button className="gap-2" onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Payment Method
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
          <CardDescription>Your account details and billing information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Account Name</p>
              <p className="font-medium">{account.Name}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Account Number</p>
              <p className="font-medium">{account.AccountNumber}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Currency</p>
              <p className="font-medium">{account.Currency}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge variant={account.Status === 'Active' ? 'default' : 'secondary'}>
                {account.Status}
              </Badge>
            </div>
          </div>
          <Button variant="outline">Update Account Information</Button>
        </CardContent>
      </Card>

      <AddPaymentMethodModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        accountId={account.Id}
        accountNumber={account.AccountNumber}
        onSuccess={() => {
          setIsAddModalOpen(false);
          refetch();
        }}
      />

      {selectedPaymentMethod && (
        <UpdatePaymentMethodModal
          isOpen={isUpdateModalOpen}
          onClose={() => {
            setIsUpdateModalOpen(false);
            setSelectedPaymentMethod(null);
          }}
          paymentMethod={selectedPaymentMethod}
          onSuccess={() => {
            setIsUpdateModalOpen(false);
            setSelectedPaymentMethod(null);
            refetch();
          }}
        />
      )}

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payment Method</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this payment method? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeletePaymentMethod}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SuccessModal
        isOpen={showDeleteSuccess}
        onClose={() => setShowDeleteSuccess(false)}
        title="Payment Method Deleted"
        description="Your payment method has been successfully deleted."
      />

      <DefaultPaymentOptionsModal
        isOpen={showDefaultPaymentOptions}
        onClose={() => {
          setShowDefaultPaymentOptions(false);
          setModalStack([]);
        }}
        onAddPaymentMethod={() => setIsAddModalOpen(true)}
        onCancelSubscription={() => {
          setShowPauseOfferModal(true);
          setModalStack(prev => [...prev, 'pauseOffer']);
        }}
        onKeepPaymentMethod={() => {}}
        onSetOtherAsDefault={handleSetOtherAsDefault}
        hasOtherPaymentMethods={allPaymentMethods?.filter((pm: any) => pm.id !== defaultPaymentMethodId && !pm.isDefault).length > 0}
        onGoBack={modalStack.length > 1 ? goBackToPreviousModal : undefined}
      />

      <CancelWithPauseOfferModal
        isOpen={showPauseOfferModal}
        onClose={() => {
          setShowPauseOfferModal(false);
          setModalStack(prev => prev.slice(0, -1));
        }}
        onPauseSubscription={() => setShowPauseModal(true)}
        onCancelSubscription={() => setShowCancelModal(true)}
        onGoBack={modalStack.length > 1 ? goBackToPreviousModal : undefined}
      />

      <SetDefaultPaymentModal
        isOpen={showSetDefaultModal}
        onClose={() => {
          setShowSetDefaultModal(false);
          setModalStack(prev => prev.slice(0, -1));
        }}
        paymentMethods={allPaymentMethods || []}
        onSetDefault={handleSetDefaultPayment}
        onGoBack={modalStack.length > 1 ? goBackToPreviousModal : undefined}
      />

      {bootstrapData?.subscription && (
        <>
          <PauseSubscriptionModal
            isOpen={showPauseModal}
            onClose={() => setShowPauseModal(false)}
            subscriptionId={bootstrapData.subscription.Id}
            subscriptionNumber={bootstrapData.subscription.Name}
            accountNumber={bootstrapData.account.AccountNumber}
            onSuccess={() => {
              setShowPauseModal(false);
              refetch();
            }}
          />

          <CancelSubscriptionModal
            isOpen={showCancelModal}
            onClose={() => setShowCancelModal(false)}
            subscriptionId={bootstrapData.subscription.Id}
            subscriptionNumber={bootstrapData.subscription.Name}
            accountNumber={bootstrapData.account.AccountNumber}
            onSuccess={() => {
              setShowCancelModal(false);
              refetch();
            }}
          />
        </>
      )}
    </div>
  );
}
