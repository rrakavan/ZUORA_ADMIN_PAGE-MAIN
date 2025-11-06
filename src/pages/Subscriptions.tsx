import { Check, ArrowUpRight, Pause, Play, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { zuoraApiClient } from "../services/apiClient";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { PauseSubscriptionModal } from "@/components/PauseSubscriptionModal";
import { CancelSubscriptionModal } from "@/components/CancelSubscriptionModal";
import { AvailablePlans } from "@/components/AvailablePlans";
import { useToast } from "@/hooks/use-toast";
import { useBillingPreview } from "@/hooks/useBillingPreview";

export default function Subscriptions() {
  const { accountId } = useAuth();
  const queryClient = useQueryClient();
  const [isPauseModalOpen, setIsPauseModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const { toast } = useToast();

  const { data: bootstrapData, isLoading, error } = useQuery({
    queryKey: ['bootstrap', accountId],
    queryFn: () => zuoraApiClient.getBootstrapData(accountId!),
    enabled: !!accountId,
  });

  const { 
    formattedNextBillingDate,
    isLoading: isLoadingBillingPreview 
  } = useBillingPreview();

  // Load plans after bootstrap data is available
  useEffect(() => {
    if (!bootstrapData) return;
    
    const loadPlans = async () => {
      setIsLoadingPlans(true);
      
      try {
        // Fetch subscription rate plans first
        const subscriptionId = bootstrapData.subscription.Id;
        const ratePlansResponse = await zuoraApiClient.getSubscriptionRatePlans(subscriptionId);
        const subscriptionRatePlans = ratePlansResponse.records || [];
        
        const ratePlansData = await zuoraApiClient.getProductRatePlans();
        const ratePlans = ratePlansData.records || [];
        
        // Process plans
        const plansWithDetails = ratePlans.map((ratePlan: any) => {
          const currentSubscriptionPlanName = bootstrapData.subscription?.RatePlanName;
          const isCurrent = currentSubscriptionPlanName === ratePlan.name;
          
          // Find the actual rate plan ID from the subscription
          const currentRatePlanId = isCurrent 
            ? subscriptionRatePlans.find((rp: any) => 
                rp.Name === ratePlan.name
              )?.Id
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
        // Error fetching plans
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

  const handlePlanChange = async (plan: any) => {
    // Find the current plan's rate plan ID
    const currentPlan = availablePlans.find(p => p.isCurrent);
    if (!currentPlan?.currentRatePlanId) {
      toast({
        title: "Error",
        description: "Could not identify current plan. Please try again.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      await zuoraApiClient.changePlan({
        accountNumber: accountId!,
        subscriptionNumber: bootstrapData.subscription.SubscriptionNumber,
        currentRatePlanId: currentPlan.currentRatePlanId,
        newProductRatePlanId: plan.productRatePlanId
      });
      
      toast({
        title: "Success",
        description: `Successfully changed to ${plan.name} plan with immediate effect and proration.`,
      });
      
      // Invalidate and refetch data instead of reloading page
      await queryClient.invalidateQueries({ queryKey: ['bootstrap', accountId] });
      
      // Also reload plans
      setIsLoadingPlans(true);
      // The useEffect will automatically reload plans when bootstrapData changes
      
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.reasons?.[0]?.message || "Failed to change plan.",
        variant: "destructive",
      });
    }
  };

  const handleResume = async () => {
    if (!bootstrapData?.subscription) return;
    
    try {
      await zuoraApiClient.resumeSubscription(bootstrapData.subscription.Id);
      toast({
        title: "Success",
        description: `Subscription ${bootstrapData.subscription.SubscriptionNumber} has been resumed successfully.`,
      });
      // Data will refresh automatically via React Query
    } catch (error: any) {
      // Error resuming subscription
      toast({
        title: "Error",
        description: error.message || "Failed to resume subscription. Please try again.",
        variant: "destructive",
      });
    }
  };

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

  const subscription = bootstrapData.subscription;
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Subscription</h1>
        <p className="text-muted-foreground mt-1">
          Manage your plan and explore upgrade options
        </p>
      </div>

      {subscription ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Subscription #{subscription.SubscriptionNumber}</CardTitle>
                <CardDescription>Started on {new Date(subscription.TermStartDate).toLocaleDateString()}</CardDescription>
              </div>
              <Badge variant={subscription.Status === 'Active' ? 'default' : 'secondary'} className="text-base px-4 py-1">
                {subscription.Status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Plan Name</p>
                <p className="text-2xl font-bold">{subscription.RatePlanName || 'N/A'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Term Start</p>
                <p className="text-xl font-semibold">{new Date(subscription.TermStartDate).toLocaleDateString()}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Next Bill Date</p>
                <p className="text-xl font-semibold">
                  {isLoadingBillingPreview ? 'Loading...' : formattedNextBillingDate}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Term End</p>
                <p className="text-xl font-semibold">
                  {subscription.TermEndDate 
                    ? new Date(subscription.TermEndDate).toLocaleDateString()
                    : 'No end date (Evergreen)'}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subscription ID</span>
                <span className="font-semibold">{subscription.Id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={subscription.Status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                  {subscription.Status}
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Account Number</span>
                <span className="font-semibold">{bootstrapData.account.AccountNumber}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              {subscription.state === 'active' ? (
                <Button 
                  variant="outline" 
                  onClick={() => setIsPauseModalOpen(true)}
                  className="gap-2"
                >
                  <Pause className="h-4 w-4" />
                  Pause Subscription
                </Button>
              ) : (subscription.state === 'paused' || subscription.state === 'suspended') ? (
                <Button 
                  variant="outline" 
                  onClick={handleResume}
                  className="gap-2"
                >
                  <Play className="h-4 w-4" />
                  Resume Subscription
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  Subscription {subscription.state}
                </Button>
              )}
              <Button 
                variant="destructive" 
                onClick={() => setIsCancelModalOpen(true)}
                disabled={subscription.state === 'canceled' || subscription.state === 'cancelled' || subscription.Status === 'Cancelled'}
                className="gap-2"
              >
                <X className="h-4 w-4" />
                Cancel Subscription
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <h3 className="text-lg font-semibold mb-2">No Active Subscription</h3>
              <p className="text-muted-foreground mb-4">
                You don't have an active subscription at the moment.
              </p>
              <Button>Create New Subscription</Button>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Modals */}
      {subscription && (
        <>
          <PauseSubscriptionModal
            isOpen={isPauseModalOpen}
            onClose={() => setIsPauseModalOpen(false)}
            subscriptionId={subscription.Id}
            subscriptionNumber={subscription.SubscriptionNumber}
            accountNumber={bootstrapData.account.AccountNumber}
            onSuccess={() => {
              setIsPauseModalOpen(false);
              // Data will refresh automatically via React Query
            }}
          />
          
          <CancelSubscriptionModal
            isOpen={isCancelModalOpen}
            onClose={() => setIsCancelModalOpen(false)}
            subscriptionId={subscription.Id}
            subscriptionNumber={subscription.SubscriptionNumber}
            accountNumber={bootstrapData.account.AccountNumber}
            onSuccess={() => {
              setIsCancelModalOpen(false);
              // Data will refresh automatically via React Query
            }}
          />
        </>
      )}
      
      {/* Available Plans Section */}
      <AvailablePlans
        plans={availablePlans}
        onSelectPlan={handlePlanChange}
      />
    </div>
  );
}
