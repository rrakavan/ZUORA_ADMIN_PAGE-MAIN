import { Calendar, DollarSign, CreditCard, Package } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useBootstrapData } from "@/hooks/useBootstrapData";
import { useBillingPreview } from "@/hooks/useBillingPreview";
import { PageLoadingState, ErrorState } from "@/components/ui/DataStates";
import { formatCurrency } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/constants/routes";

export default function Dashboard() {
  const { accountId } = useAuth();
  const navigate = useNavigate();

  const { 
    bootstrapData, 
    isLoading, 
    error, 
    refetchBootstrap 
  } = useBootstrapData();

  const { 
    formattedNextBillingDate,
    isLoading: isLoadingBillingPreview,
    error: billingPreviewError
  } = useBillingPreview();

  if (isLoading || isLoadingBillingPreview) {
    return <PageLoadingState layout="dashboard" />;
  }

  if (error || billingPreviewError) {
    return <ErrorState error={error || billingPreviewError} onRetry={refetchBootstrap} />;
  }

  if (!bootstrapData) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">No Data Available</h1>
          <p className="text-muted-foreground mt-1">
            No account data found
          </p>
        </div>
      </div>
    );
  }

  const { account, subscription, invoices, paymentMethods } = bootstrapData;

  // Calculate payment status from invoice data
  const getPaymentStatus = () => {
    if (!invoices || invoices.length === 0) {
      return {
        value: 'Unknown',
        change: 'No invoices found',
        type: 'neutral'
      };
    }

    const totalBalance = invoices.reduce((sum: number, inv: any) => {
      const balance = inv.balance || inv.Balance || 0;
      const amount = inv.amount || inv.Amount || 0;
      return sum + balance;
    }, 0);

    const overdueCount = invoices.filter((inv: any) => {
      const balance = inv.balance || inv.Balance || 0;
      const dueDate = inv.dueDate || inv.DueDate || inv.InvoiceDate;
      if (!dueDate) return false;
      return balance > 0 && new Date(dueDate) < new Date();
    }).length;

    // Check for overdue invoices
    if (overdueCount > 0) {
      return {
        value: 'Overdue',
        change: `${overdueCount} invoice${overdueCount > 1 ? 's' : ''} overdue`,
        type: 'negative'
      };
    }

    // Check for outstanding balance
    if (totalBalance > 0) {
      return {
        value: 'Balance Due',
        change: `${totalBalance.toFixed(2)} outstanding`,
        type: 'neutral'
      };
    }

    // All paid
    return {
      value: 'Up to date',
      change: 'All payments current',
      type: 'positive'
    };
  };

  const paymentStatus = getPaymentStatus();

  // Get last payment date from payments array
  const getLastPaymentDate = () => {
    if (!bootstrapData?.payments || bootstrapData.payments.length === 0) {
      return {
        formatted: 'No payments',
        date: null
      };
    }

    // Find the most recent payment (by payment date or effective date)
    const sortedPayments = [...bootstrapData.payments].sort((a: any, b: any) => {
      const dateA = new Date(a.effectiveDate || a.paymentDate || a.createdDate || 0);
      const dateB = new Date(b.effectiveDate || b.paymentDate || b.createdDate || 0);
      return dateB.getTime() - dateA.getTime();
    });

    const lastPayment = sortedPayments[0];
    const paymentDate = lastPayment.effectiveDate || lastPayment.paymentDate || lastPayment.createdDate;

    if (!paymentDate) {
      return {
        formatted: 'No date available',
        date: null
      };
    }

    return {
      formatted: new Date(paymentDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }),
      date: paymentDate
    };
  };

  const lastPayment = getLastPaymentDate();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Welcome back, {account.Name}!</h1>
        <p className="text-muted-foreground mt-1">
          Here's an overview of your subscription and account
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        {(() => {
          const state = (subscription?.state || '').toLowerCase();
          const statusLabel = state === 'active'
            ? 'Active'
            : (state === 'canceled' || state === 'cancelled')
              ? 'Canceled'
              : (subscription?.state || '');
          const statusType = state === 'active'
            ? 'positive'
            : (state === 'canceled' || state === 'cancelled')
              ? 'negative'
              : 'neutral';
          return (
            <MetricCard
              title="Current Plan"
              value={subscription?.RatePlanName || 'No Plan'}
              change={statusLabel}
              changeType={statusType as any}
              icon={Package}
              onClick={() => navigate(ROUTES.SUBSCRIPTION)}
            />
          );
        })()}
                <MetricCard
                  title="Monthly Payment"
                  value={subscription?.salesPrice ? formatCurrency(subscription.salesPrice, account.Currency) : 'N/A'}
                  change="per month"
                  changeType="neutral"
                  icon={DollarSign}
                  onClick={() => navigate(ROUTES.BILLING)}
                />
        <MetricCard
          title="Next Billing Date"
          value={formattedNextBillingDate}
          change="Auto-renewal enabled"
          changeType="neutral"
          icon={Calendar}
          onClick={() => navigate(ROUTES.BILLING)}
        />
        <MetricCard
          title="Last Payment Date"
          value={lastPayment.formatted}
          change={lastPayment.date ? "Payment received" : ""}
          changeType="neutral"
          icon={Calendar}
          onClick={() => navigate(ROUTES.BILLING)}
        />
        <MetricCard
          title="Payment Status"
          value={paymentStatus.value}
          change={paymentStatus.change}
          changeType={paymentStatus.type}
          icon={CreditCard}
          onClick={() => navigate(ROUTES.PAYMENT)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-7">
        <Card 
          className="lg:col-span-4 cursor-pointer hover:shadow-lg transition-all duration-300"
          onClick={() => navigate(ROUTES.SETTINGS)}
        >
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
            <CardDescription>Your account information and subscription details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
              <div className="space-y-1">
                <h3 className="font-semibold text-lg">{account.Name}</h3>
                <p className="text-sm text-muted-foreground">Account #{account.AccountNumber}</p>
              </div>
              <Badge variant={account.Status === 'Active' ? 'default' : 'secondary'} className="text-sm">
                {account.Status}
              </Badge>
            </div>

            <div className="space-y-3 pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Account ID</span>
                <span className="font-semibold">{account.Id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Currency</span>
                <span className="font-semibold">{account.Currency}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Created</span>
                <span className="font-semibold">{new Date(account.CreatedDate).toLocaleDateString()}</span>
              </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Billing Amount</span>
                        <span className="font-semibold">{subscription?.salesPrice ? `${formatCurrency(subscription.salesPrice, account.Currency)}/month` : 'N/A'}</span>
                      </div>
            </div>

            {subscription && (
              <div className="pt-4 border-t">
                <h4 className="font-semibold mb-3">Active Subscription</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Plan</span>
                    <span className="font-semibold">{subscription.RatePlanName || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subscription #</span>
                    <span className="font-semibold">{subscription.SubscriptionNumber}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <Badge variant={subscription.Status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                      {subscription.Status}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Term Start</span>
                    <span className="font-semibold">{new Date(subscription.TermStartDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Term End</span>
                    <span className="font-semibold">
                      {subscription.TermEndDate 
                        ? new Date(subscription.TermEndDate).toLocaleDateString()
                        : 'No end date (Evergreen)'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
            <CardDescription>Your payment history</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {invoices.length > 0 ? (
              invoices.slice(0, 5).map((invoice) => (
                <div
                  key={invoice.Id || invoice.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => navigate(ROUTES.BILLING)}
                >
                  <div>
                    <p className="font-medium text-sm">{invoice.InvoiceNumber || invoice.invoiceNumber}</p>
                    <p className="text-xs text-muted-foreground">{new Date(invoice.InvoiceDate || invoice.invoiceDate).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(invoice.Amount || invoice.amount || 0, invoice.Currency || 'USD')}</p>
                    <Badge variant={(invoice.Status || invoice.status) === 'Posted' ? 'default' : 'secondary'} className="text-xs">
                      {invoice.Status || invoice.status}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <p>No invoices found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
