// Custom hook for billing preview data
// Provides accurate next billing date using Zuora's billing preview API

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { zuoraApiClient } from '@/services/apiClient';
import { QUERY_KEYS } from '@/constants/queryKeys';
import { logger } from '@/lib/logger';
import type { BillingPreviewResponse, BillingPreviewItem } from '@/types/zuora';

export const useBillingPreview = (targetDate?: string) => {
  const { accountId } = useAuth();

  const query = useQuery({
    queryKey: ['billing-preview', accountId, targetDate],
    queryFn: () => zuoraApiClient.getBillingPreview(accountId!, targetDate),
    enabled: !!accountId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error) => {
      // Don't retry on 404 or 401 errors
      if (error && typeof error === 'object' && 'response' in error) {
        const apiError = error as any;
        if (apiError.response?.status === 404 || apiError.response?.status === 401) {
          return false;
        }
      }
      return failureCount < 3;
    },
    onError: (error) => {
      logger.error('Billing preview fetch failed:', error);
    },
  });

  // Helper function to get the next billing date
  const getNextBillingDate = (): string | null => {
    if (!query.data?.invoiceItems?.length) return null;
    
    // Find the earliest serviceEndDate from recurring charges
    const recurringCharges = query.data.invoiceItems.filter(
      item => item.chargeType === 'Recurring' && item.processingType === 'Charge'
    );
    
    if (recurringCharges.length === 0) return null;
    
    // Sort by serviceEndDate and get the earliest (next billing date)
    const sortedCharges = recurringCharges.sort(
      (a, b) => new Date(a.serviceEndDate).getTime() - new Date(b.serviceEndDate).getTime()
    );
    
    return sortedCharges[0].serviceEndDate;
  };

  // Helper function to get upcoming charges
  const getUpcomingCharges = (): BillingPreviewItem[] => {
    if (!query.data?.invoiceItems?.length) return [];
    
    // Filter for recurring charges and sort by service end date
    return query.data.invoiceItems
      .filter(item => item.chargeType === 'Recurring' && item.processingType === 'Charge')
      .sort((a, b) => new Date(a.serviceEndDate).getTime() - new Date(b.serviceEndDate).getTime());
  };

  // Helper function to get total upcoming amount
  const getUpcomingAmount = (): number => {
    const upcomingCharges = getUpcomingCharges();
    return upcomingCharges.reduce((total, charge) => total + charge.chargeAmount, 0);
  };

  // Helper function to format next billing date for display
  const getFormattedNextBillingDate = (): string => {
    const nextDate = getNextBillingDate();
    if (!nextDate) return 'N/A';
    
    return new Date(nextDate).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  return {
    // Original query data
    ...query,
    
    // Convenience properties
    billingPreview: query.data,
    invoiceItems: query.data?.invoiceItems || [],
    
    // Helper functions
    getNextBillingDate,
    getFormattedNextBillingDate,
    getUpcomingCharges,
    getUpcomingAmount,
    
    // Computed properties
    hasData: !!query.data,
    hasUpcomingCharges: getUpcomingCharges().length > 0,
    nextBillingDate: getNextBillingDate(),
    formattedNextBillingDate: getFormattedNextBillingDate(),
    upcomingAmount: getUpcomingAmount(),
  };
};
