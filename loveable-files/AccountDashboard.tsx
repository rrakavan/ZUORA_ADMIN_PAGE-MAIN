import React from 'react';
import { useAccount } from '../contexts/AccountContext';
import type { ZuoraPaymentMethod, ZuoraInvoice, ZuoraSubscription } from '../types/zuora';

export const AccountDashboard: React.FC = () => {
  const { account, bootstrap, reset } = useAccount();

  if (!account || !bootstrap) {
    return <div>Please log in to view your account dashboard.</div>;
  }

  const { account: zuoraAccount, subscription, paymentMethods, invoices } = bootstrap;

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="account-dashboard">
      <div className="dashboard-header">
        <h2>Account Dashboard</h2>
        <button onClick={reset} className="logout-btn">
          Logout
        </button>
      </div>

      {/* Account Information */}
      <div className="section">
        <h3>Account Information</h3>
        <div className="info-grid">
          <div><strong>Name:</strong> {account.name}</div>
          <div><strong>Email:</strong> {account.email || 'N/A'}</div>
          <div><strong>Account Number:</strong> {zuoraAccount.AccountNumber}</div>
          <div><strong>Status:</strong> {zuoraAccount.Status}</div>
          <div><strong>Currency:</strong> {zuoraAccount.Currency}</div>
          <div><strong>Created:</strong> {formatDate(zuoraAccount.CreatedDate)}</div>
        </div>
      </div>

      {/* Subscription Information */}
      {subscription && (
        <div className="section">
          <h3>Subscription</h3>
          <div className="info-grid">
            <div><strong>Subscription Number:</strong> {subscription.SubscriptionNumber}</div>
            <div><strong>Status:</strong> {subscription.Status}</div>
            <div><strong>Term Start:</strong> {formatDate(subscription.TermStartDate)}</div>
            <div><strong>Term End:</strong> {formatDate(subscription.TermEndDate)}</div>
            <div><strong>Auto Renew:</strong> {subscription.AutoRenew ? 'Yes' : 'No'}</div>
            {subscription.CancelledDate && (
              <div><strong>Cancelled:</strong> {formatDate(subscription.CancelledDate)}</div>
            )}
          </div>
        </div>
      )}

      {/* Payment Methods */}
      <div className="section">
        <h3>Payment Methods ({paymentMethods.length})</h3>
        {paymentMethods.length > 0 ? (
          <div className="payment-methods">
            {paymentMethods.map((pm: ZuoraPaymentMethod) => (
              <div key={pm.Id} className="payment-method">
                <div><strong>Type:</strong> {pm.Type}</div>
                {pm.CreditCardType && (
                  <div><strong>Card Type:</strong> {pm.CreditCardType}</div>
                )}
                {pm.CreditCardMaskNumber && (
                  <div><strong>Card Number:</strong> ****{pm.CreditCardMaskNumber}</div>
                )}
                {pm.BankAccountType && (
                  <div><strong>Bank Account Type:</strong> {pm.BankAccountType}</div>
                )}
                {pm.BankAccountMaskNumber && (
                  <div><strong>Account Number:</strong> ****{pm.BankAccountMaskNumber}</div>
                )}
                <div><strong>Status:</strong> {pm.Status}</div>
                <div><strong>Created:</strong> {formatDate(pm.CreatedDate)}</div>
              </div>
            ))}
          </div>
        ) : (
          <p>No payment methods found.</p>
        )}
      </div>

      {/* Invoices */}
      <div className="section">
        <h3>Recent Invoices ({invoices.length})</h3>
        {invoices.length > 0 ? (
          <div className="invoices">
            {invoices.slice(0, 10).map((invoice: ZuoraInvoice) => (
              <div key={invoice.Id} className="invoice">
                <div><strong>Invoice Number:</strong> {invoice.InvoiceNumber}</div>
                <div><strong>Status:</strong> {invoice.Status}</div>
                <div><strong>Amount:</strong> {formatCurrency(invoice.Amount, invoice.Currency)}</div>
                <div><strong>Balance:</strong> {formatCurrency(invoice.Balance, invoice.Currency)}</div>
                <div><strong>Invoice Date:</strong> {formatDate(invoice.InvoiceDate)}</div>
                <div><strong>Due Date:</strong> {formatDate(invoice.DueDate)}</div>
              </div>
            ))}
            {invoices.length > 10 && (
              <p>... and {invoices.length - 10} more invoices</p>
            )}
          </div>
        ) : (
          <p>No invoices found.</p>
        )}
      </div>
    </div>
  );
};
