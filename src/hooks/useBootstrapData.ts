// Custom hook for bootstrap data fetching
// Centralizes bootstrap data logic and provides consistent interface

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { zuoraApiClient } from '@/services/apiClient';
import { QUERY_KEYS } from '@/constants/queryKeys';
import { logger } from '@/lib/logger';
import type { BootstrapData } from '@/types/zuora';

export const useBootstrapData = () => {
  const { accountId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: QUERY_KEYS.BOOTSTRAP(accountId!),
    queryFn: () => zuoraApiClient.getBootstrapData(accountId!),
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
      logger.error('Bootstrap data fetch failed:', error);
    },
  });

  // Helper function to invalidate bootstrap data
  const invalidateBootstrap = async () => {
    if (accountId) {
      logger.info('Invalidating bootstrap data');
      await queryClient.invalidateQueries({ 
        queryKey: QUERY_KEYS.BOOTSTRAP(accountId) 
      });
    }
  };

  // Helper function to refetch bootstrap data
  const refetchBootstrap = async () => {
    if (accountId) {
      logger.info('Refetching bootstrap data');
      return await query.refetch();
    }
  };

  // Helper function to get related query keys for invalidation
  const getRelatedQueryKeys = () => {
    if (!accountId) return [];
    return [
      QUERY_KEYS.BOOTSTRAP(accountId),
      QUERY_KEYS.PAYMENT_METHODS(accountId),
      QUERY_KEYS.ALL_PAYMENT_METHODS(accountId),
      QUERY_KEYS.INVOICES(accountId),
    ];
  };

  // Helper function to invalidate all related data
  const invalidateAllRelated = async () => {
    if (accountId) {
      logger.info('Invalidating all related data');
      const relatedKeys = getRelatedQueryKeys();
      await Promise.all(
        relatedKeys.map(key => 
          queryClient.invalidateQueries({ queryKey: key })
        )
      );
    }
  };

  return {
    // Original query data
    ...query,
    
    // Convenience properties
    bootstrapData: query.data,
    account: query.data?.account,
    subscription: query.data?.subscription,
    paymentMethods: query.data?.paymentMethods,
    invoices: query.data?.invoices,
    
    // Helper functions
    invalidateBootstrap,
    refetchBootstrap,
    invalidateAllRelated,
    getRelatedQueryKeys,
    
    // Computed properties
    hasData: !!query.data,
    hasAccount: !!query.data?.account,
    hasSubscription: !!query.data?.subscription,
    hasPaymentMethods: !!(query.data?.paymentMethods?.length),
    hasInvoices: !!(query.data?.invoices?.length),
  };
};

// Hook for contact data (depends on bootstrap data)
export const useContactData = (contactId?: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.CONTACT(contactId!),
    queryFn: () => zuoraApiClient.getContact(contactId!),
    enabled: !!contactId,
    staleTime: 10 * 60 * 1000, // 10 minutes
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
      logger.error('Contact data fetch failed:', error);
    },
  });
};

// Hook for payment methods data
export const usePaymentMethodsData = (accountId?: string, options?: { isDefaultOnly?: boolean; isActiveOnly?: boolean }) => {
  return useQuery({
    queryKey: QUERY_KEYS.ALL_PAYMENT_METHODS(accountId!),
    queryFn: () => zuoraApiClient.getAllPaymentMethods(accountId!, options),
    enabled: !!accountId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error) => {
      if (error && typeof error === 'object' && 'response' in error) {
        const apiError = error as any;
        if (apiError.response?.status === 404 || apiError.response?.status === 401) {
          return false;
        }
      }
      return failureCount < 3;
    },
    onError: (error) => {
      logger.error('Payment methods fetch failed:', error);
    },
  });
};
