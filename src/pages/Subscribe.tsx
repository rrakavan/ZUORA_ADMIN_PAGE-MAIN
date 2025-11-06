import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { zuoraApiClient } from "@/services/apiClient";
import { useCart } from "@/contexts/CartContext";
import { CartPrompt } from "@/components/CartPrompt";
import { GlobalHeader } from "@/components/GlobalHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import type { CartPlan } from "@/types/zuora";

export default function Subscribe() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addPlan } = useCart();
  const [plans, setPlans] = useState<CartPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<CartPlan | null>(null);
  const [showCartPrompt, setShowCartPrompt] = useState(false);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    setIsLoading(true);
    try {
      const ratePlansData = await zuoraApiClient.getProductRatePlans();
      const ratePlans = ratePlansData.records || [];

      // Process plans similar to Subscriptions page
      const plansWithDetails: CartPlan[] = ratePlans.map((ratePlan: any) => {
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
          productRatePlanId: ratePlan.id,
        };
      });

      // Deduplicate by plan name
      const uniquePlansMap = new Map();
      for (const plan of plansWithDetails) {
        if (!uniquePlansMap.has(plan.name)) {
          uniquePlansMap.set(plan.name, plan);
        }
      }
      const uniquePlans = Array.from(uniquePlansMap.values()) as CartPlan[];
      uniquePlans.sort((a, b) => a.price - b.price);

      setPlans(uniquePlans);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load available plans.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlanSelect = (plan: CartPlan) => {
    addPlan(plan);
    setSelectedPlan(plan);
    setShowCartPrompt(true);
  };

  const handleGoToCheckout = () => {
    navigate("/checkout");
  };

  if (isLoading) {
    return (
      <>
        <GlobalHeader />
        <div className="container mx-auto py-8 space-y-6 animate-fade-in pt-24">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
          <div className="grid gap-6 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-80" />
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <GlobalHeader />
      <div className="container mx-auto py-8 space-y-6 animate-fade-in pt-24">
        <div className="flex items-center gap-3 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Choose Your Plan</h1>
            <p className="text-muted-foreground mt-1">
              Select a subscription plan that fits your needs
            </p>
          </div>
        </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.id}
            className="hover:shadow-lg transition-shadow relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
            <CardHeader className="relative">
              <CardTitle className="text-xl">{plan.name}</CardTitle>
              {plan.description && (
                <CardDescription className="mt-1">{plan.description}</CardDescription>
              )}
              <div className="mt-4">
                <span className="text-4xl font-bold">
                  {formatCurrency(plan.price, plan.currency)}
                </span>
                <span className="text-muted-foreground">/month</span>
              </div>
            </CardHeader>
            <CardContent className="relative space-y-4">
              {plan.features && plan.features.length > 0 ? (
                <ul className="space-y-2">
                  {plan.features.map((feature: any) => (
                    <li key={feature.Id} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature.Name}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-4">
                  <p className="text-sm text-muted-foreground text-center">
                    Contact us for plan details
                  </p>
                </div>
              )}

              <Button
                className="w-full"
                onClick={() => handlePlanSelect(plan)}
              >
                Select Plan
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedPlan && (
        <CartPrompt
          isOpen={showCartPrompt}
          onClose={() => setShowCartPrompt(false)}
          onGoToCheckout={handleGoToCheckout}
          planName={selectedPlan.name}
          planPrice={selectedPlan.price}
          currency={selectedPlan.currency}
        />
      )}
      </div>
    </>
  );
}


