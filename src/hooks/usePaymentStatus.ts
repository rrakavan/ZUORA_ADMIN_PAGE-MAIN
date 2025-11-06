// Custom hook for payment status
// Provides intelligent payment status based on invoice balances

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { zuoraApiClient } from '@/services/apiClient';
import { logger } from '@/lib/logger';

export const usePaymentStatus = () => {
  const { accountId } = useAuth();

  const query = useQuery({
    queryKey: ['payment-status', accountId],
    queryFn: () => zuoraApiClient.getInvoiceBalances(accountId!),
    enabled: !!accountId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 2,
    onError: (error) => {
      logger.error('Payment status fetch failed:', error);
    },
  });

  // Calculate payment status
  const getPaymentStatus = () => {
    if (!query.data) {
      return {
        value: 'Unknown',
        change: 'Loading payment status',
        type: 'neutral' as const
      };
    }

    const { totalBalance, overdueCount, hasOutstandingBalance } = query.data;

    // Check for overdue invoices
    if (overdueCount > 0) {
      return {
        value: 'Overdue',
        change: `${overdueCount} invoice${overdueCount > 1 ? 's' : ''} overdue`,
        type: 'negative' as const
      };
    }

    // Check for outstanding balance
    if (hasOutstandingBalance && totalBalance > 0) {
      return {
        value: 'Balance Due',
        change: `${totalBalance.toFixed(2)} outstanding`,
        type: 'neutral' as const
      };
    }

    // All paid
    return {
      value: 'Up to date',
      change: 'All payments current',
      type: 'positive' as const
    };
  };

  return {
    ...query,
    paymentStatusData: query.data,
    paymentStatus: getPaymentStatus(),
    totalBalance: query.data?.totalBalance || 0,
    overdueCount: query.data?.overdueCount || 0,
    hasOutstandingBalance: query.data?.hasOutstandingBalance || false,
  };
};

