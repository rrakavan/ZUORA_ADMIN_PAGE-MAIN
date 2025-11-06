# Fix Subscriptions Page - Option 1: Copy Dashboard Pattern

## Overview

Fix the hanging Subscriptions page by copying the proven, working pattern from Dashboard.tsx. This approach uses React Query's `useQuery` to fetch bootstrap data directly, eliminating complex AccountContext dependencies.

## Why This Approach?

- ✅ **Proven to work** - Dashboard uses this exact pattern successfully
- ✅ **Simple & reliable** - No complex context dependencies
- ✅ **React Query handles caching** - Data is cached automatically, no duplication
- ✅ **Independent components** - Each page manages its own data flow
- ✅ **Quick to implement** - 5-10 minute fix
- ✅ **Easy to maintain** - Standard React Query pattern

## Current Problem

The Subscriptions page is hanging because:
1. It uses `useAccount()` from AccountContext to get bootstrap data
2. AccountContext doesn't auto-load bootstrap data reliably
3. Complex async dependencies cause race conditions
4. Page waits forever for data that never loads

## Solution

Copy the Dashboard pattern exactly:
1. Remove `useAccount()` dependency
2. Use `useQuery` to fetch bootstrap data directly
3. Fetch plans after bootstrap data is available
4. Simple, linear data flow

## Implementation Steps

### 1. Update Subscriptions.tsx Imports

**Current:**
```typescript
import { useAccount } from "@/contexts/AccountContext";
```

**Change to:**
```typescript
import { useQuery } from "@tanstack/react-query";
```

### 2. Replace useAccount with useQuery

**Current:**
```typescript
const { accountId } = useAuth();
const { bootstrapData } = useAccount();
```

**Change to (copy from Dashboard):**
```typescript
const { accountId } = useAuth();

const { data: bootstrapData, isLoading, error } = useQuery({
  queryKey: ['bootstrap', accountId],
  queryFn: () => zuoraApiClient.getBootstrapData(accountId!),
  enabled: !!accountId,
});
```

### 3. Simplify Plan Loading Logic

**Replace the complex useEffect with:**
```typescript
useEffect(() => {
  if (!bootstrapData) return;
  
  const loadPlans = async () => {
    setIsLoadingPlans(true);
    
    try {
      const ratePlansData = await zuoraApiClient.getProductRatePlans();
      const ratePlans = ratePlansData.records || [];
      
      // Process plans
      const plansWithDetails = ratePlans.map((ratePlan: any) => {
        const currentSubscriptionPlanName = 
          bootstrapData.subscription?.RatePlanName || 
          bootstrapData.subscription?.ratePlans?.[0]?.ratePlanName ||
          bootstrapData.subscription?.ratePlans?.[0]?.productRatePlanName;
        const isCurrent = currentSubscriptionPlanName === ratePlan.name;
        
        const currentRatePlanId = isCurrent 
          ? bootstrapData.subscription?.ratePlans?.find((rp: any) => 
              rp.ratePlanName === ratePlan.name || rp.productRatePlanName === ratePlan.name
            )?.id
          : null;
        
        let price = 0;
        if (ratePlan.name.toLowerCase().includes('delivery')) {
          price = 19.99;
        } else if (ratePlan.name.toLowerCase().includes('premium')) {
          price = 9.99;
        } else {
          price = 29.99;
        }
        
        return {
          id: ratePlan.id,
          name: ratePlan.name,
          description: ratePlan.description || '',
          price,
          currency: 'EUR',
          features: [],
          isCurrent,
          productRatePlanId: ratePlan.id,
          currentRatePlanId
        };
      }).filter(p => p !== null);
      
      // Deduplicate by plan name
      const uniquePlansMap = new Map();
      for (const plan of plansWithDetails) {
        if (!uniquePlansMap.has(plan.name)) {
          uniquePlansMap.set(plan.name, plan);
        }
      }
      const uniquePlans = Array.from(uniquePlansMap.values());
      uniquePlans.sort((a, b) => a.price - b.price);
      
      setAvailablePlans(uniquePlans);
    } catch (error) {
      console.error('Error fetching plans:', error);
      toast({
        title: "Error",
        description: "Failed to load available plans.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPlans(false);
    }
  };

  loadPlans();
}, [bootstrapData]); // Only depend on bootstrapData
```

### 4. Update Loading States

**Replace the loading check:**
```typescript
if (isLoading) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 mt-2" />
      </div>
      <Skeleton className="h-96" />
      <div className="grid gap-6 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-80" />
        ))}
      </div>
    </div>
  );
}

if (error) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Error Loading Subscription</h1>
        <p className="text-muted-foreground mt-1">
          There was an error loading your subscription data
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
        <h1 className="text-3xl font-bold tracking-tight">No Subscription Data</h1>
        <p className="text-muted-foreground mt-1">
          No subscription data found
        </p>
      </div>
    </div>
  );
}

// Show loading state while plans are loading
if (isLoadingPlans) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Subscription</h1>
        <p className="text-muted-foreground mt-1">Loading available plans...</p>
      </div>
      <Skeleton className="h-96" />
      <div className="grid gap-6 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-80" />
        ))}
      </div>
    </div>
  );
}
```

### 5. Clean Up Debug Console Logs

Remove all the debugging console.log statements:
- Remove `console.log('Subscriptions component rendering...')`
- Remove `console.log('Subscriptions state:', ...)`
- Remove `console.log('Subscriptions useEffect triggered, ...')`
- Remove `console.log('No bootstrap data yet, ...')`
- Remove `console.log('Loading plans...')`
- Remove `console.log('Setting mock plans:', ...)`
- Remove `console.log('Plan loading complete')`

### 6. Remove Mock Data

Replace the mock plans with real API call to fetch plans from Zuora.

## Files to Modify

1. **`src/pages/Subscriptions.tsx`**
   - Remove `useAccount` import
   - Add `useQuery` import (if not already present)
   - Replace `useAccount()` with `useQuery()` for bootstrap data
   - Simplify plan loading logic
   - Update loading states
   - Remove debug logs
   - Remove mock data

## Expected Result

After implementing Option 1:

1. **✅ Page loads immediately** - No hanging or infinite loops
2. **✅ Bootstrap data fetches** - React Query handles it automatically
3. **✅ Plans load after bootstrap** - Clear, linear data flow
4. **✅ Loading states work** - Proper skeletons while loading
5. **✅ Error handling works** - Shows errors if API fails
6. **✅ Current plan detected** - "Delivery+" shows "Current" badge
7. **✅ Plans display correctly** - Deduplicated, sorted by price
8. **✅ React Query caching** - Data cached between page navigations

## Benefits

- **Reliability**: Uses the exact pattern that works in Dashboard
- **Simplicity**: No complex context dependencies
- **Maintainability**: Standard React Query pattern
- **Performance**: React Query handles caching automatically
- **Independence**: Each page manages its own data
- **Debuggability**: Easy to trace data flow

## Testing

Test with account **A00000227**:
1. Login to the account
2. Navigate to Dashboard (should work as before)
3. Navigate to My Subscription
4. Should see:
   - Loading state briefly
   - Subscription details
   - Two plans: "Delivery+" (current) and "Premium"
   - Current plan with badge and greyed-out button

## Rollback Plan

If this doesn't work (unlikely):
- Revert Subscriptions.tsx changes
- The Dashboard pattern is proven, so this should work
- If it fails, the issue is with the API endpoint itself

## Why Not Use AccountContext?

AccountContext was designed for shared state, but:
- It doesn't reliably auto-load data
- Creates complex async dependencies
- Harder to debug
- Dashboard doesn't use it and works perfectly

React Query is the right tool for data fetching:
- Handles loading, error, caching
- Simple, predictable API
- Standard React pattern
- Each component controls its own data

## Conclusion

Option 1 is the fastest, most reliable solution. It copies a proven pattern and will have the Subscriptions page working in minutes.

