import { Download, CreditCard, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { AddPaymentMethodModal } from "@/components/AddPaymentMethodModal";
import { UpdatePaymentMethodModal } from "@/components/UpdatePaymentMethodModal";
import { SuccessModal } from "@/components/SuccessModal";
import { DefaultPaymentOptionsModal } from "@/components/DefaultPaymentOptionsModal";
import { CancelWithPauseOfferModal } from "@/components/CancelWithPauseOfferModal";
import { PauseSubscriptionModal } from "@/components/PauseSubscriptionModal";
import { CancelSubscriptionModal } from "@/components/CancelSubscriptionModal";
import { SetDefaultPaymentModal } from "@/components/SetDefaultPaymentModal";

export default function Billing() {
  const { accountId } = useAuth();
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

  const handleDownload = async (invoiceId: string, invoiceNumber: string) => {
    try {
      console.log('Downloading invoice:', { invoiceId, invoiceNumber });
      
      // Get invoice files (sorted by latest version)
      const filesResponse = await zuoraApiClient.getInvoiceFiles(invoiceId);
      console.log('Files response:', filesResponse);
      
      // Handle different response structures
      const files = filesResponse.invoiceFiles || filesResponse;
      if (!files || files.length === 0) {
        throw new Error('PDF is not available for this invoice. PDF generation may not be enabled in your Zuora environment. Please contact your administrator to enable "Invoice Posted" notifications.');
      }
      
      // Get the latest file (first in array)
      const latestFile = files[0];
      
      // Extract file ID from pdfFileUrl (e.g., "/v1/files/8a28...")
      const pdfFileUrl = latestFile.pdfFileUrl;
      if (!pdfFileUrl) {
        throw new Error('No PDF file URL found in invoice files');
      }
      
      // Extract the file ID from the URL path
      const fileId = pdfFileUrl.split('/').pop();
      if (!fileId) {
        throw new Error('Could not extract file ID from PDF URL');
      }
      
      console.log('Downloading file ID:', fileId);
      
      // Download the file
      const blob = await zuoraApiClient.downloadFile(fileId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invoiceNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast({ title: 'Success', description: `Invoice ${invoiceNumber} downloaded successfully` });
    } catch (error: any) {
      console.error('Error downloading invoice:', error);
      toast({ 
        title: 'Download Failed', 
        description: error.message || 'Failed to download invoice. The PDF may not be available yet.',
        variant: 'destructive' 
      });
    }
  };

  if (isLoading || isLoadingPMs) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <Skeleton className="h-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Error Loading Billing</h1>
          <p className="text-muted-foreground mt-1">
            There was an error loading your billing data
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
          <h1 className="text-3xl font-bold tracking-tight">No Billing Data</h1>
          <p className="text-muted-foreground mt-1">
            No billing data found
          </p>
        </div>
      </div>
    );
  }

  const { invoices, account } = bootstrapData;
  const allPaymentMethods = parsePaymentMethods(allPaymentMethodsData);
  const defaultPaymentMethodId = allPaymentMethodsData?.defaultPaymentMethodId;

  // Filter to show only default payment method on Billing page
  const displayedPaymentMethods = allPaymentMethods.filter((method) => {
    const isDefault = method.id === defaultPaymentMethodId || method.isDefault;
    return isDefault;
  });
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Billing & Invoices</h1>
        <p className="text-muted-foreground mt-1">
          View your payment history and manage billing
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment Methods</CardTitle>
          <CardDescription>Your configured payment methods</CardDescription>
        </CardHeader>
        <CardContent>
          {displayedPaymentMethods.length > 0 ? (
            <div className="space-y-4">
              {displayedPaymentMethods.map((method) => {
                const isDefault = method.id === defaultPaymentMethodId || method.isDefault;
                
                return (
                  <div key={method.id} className="flex items-center justify-between p-4 rounded-lg border bg-card">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-gradient-primary flex items-center justify-center">
                        <CreditCard className="h-5 w-5 text-primary-foreground" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{method.creditCardType || method.type || 'Payment Method'}</p>
                          {isDefault && <Badge variant="default" className="text-xs font-semibold">Default</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {method.cardNumber || method.bankAccountNumber ? 
                            `•••• ${(method.cardNumber || method.bankAccountNumber).slice(-4)}` : 
                            'Payment Method'}
                        </p>
                        {(method.expirationMonth || method.expirationYear) && (
                          <p className="text-xs text-muted-foreground">
                            Expires: {method.expirationMonth ? String(method.expirationMonth).padStart(2, '0') : 'MM'}/
                            {method.expirationYear || 'YYYY'}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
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
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Payment Methods</h3>
              <p className="text-muted-foreground mb-4">
                You haven't configured any payment methods yet.
              </p>
              <Button onClick={() => setIsAddModalOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Add Payment Method
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invoice History</CardTitle>
          <CardDescription>Download and view past invoices</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {invoices.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice Number</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow key={invoice.Id || invoice.id}>
                    <TableCell className="font-medium">{invoice.InvoiceNumber || invoice.invoiceNumber}</TableCell>
                    <TableCell>{new Date(invoice.InvoiceDate || invoice.invoiceDate).toLocaleDateString()}</TableCell>
                    <TableCell className="font-semibold">{formatCurrency(invoice.Amount || invoice.amount || 0, invoice.Currency || 'USD')}</TableCell>
                    <TableCell>
                      <Badge variant={(invoice.Status || invoice.status) === 'Posted' ? 'default' : 'secondary'}>
                        {invoice.Status || invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="gap-2"
                        onClick={() => handleDownload(invoice.Id || invoice.id!, invoice.InvoiceNumber || invoice.invoiceNumber!)}
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No invoices found</p>
            </div>
          )}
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
