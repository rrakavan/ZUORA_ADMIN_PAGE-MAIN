import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface Feature {
  Id: string;
  Name: string;
  Description?: string;
}

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  features: Feature[];
  isCurrent: boolean;
  productRatePlanId: string;
  currentRatePlanId?: string;
}

interface AvailablePlansProps {
  plans: Plan[];
  onSelectPlan: (plan: Plan) => void;
}

export function AvailablePlans({ plans, onSelectPlan }: AvailablePlansProps) {
  // Return nothing if no plans yet (silent loading)
  if (plans.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Available Plans</h2>
        <p className="text-muted-foreground mt-1">Choose the plan that best fits your needs</p>
      </div>
      
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card 
            key={plan.id} 
            className={plan.isCurrent ? "border-primary border-2" : ""}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  {plan.description && (
                    <CardDescription className="mt-1">{plan.description}</CardDescription>
                  )}
                </div>
                {plan.isCurrent && (
                  <Badge variant="default">Current</Badge>
                )}
              </div>
              <div className="mt-4">
                <span className="text-4xl font-bold">
                  {formatCurrency(plan.price, plan.currency)}
                </span>
                <span className="text-muted-foreground">/month</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {plan.features.length > 0 ? (
                <ul className="space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature.Id} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature.Name}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="py-4">
                  <p className="text-sm text-muted-foreground text-center">Contact us for plan details</p>
                </div>
              )}
              
              <Button
                className="w-full"
                variant={plan.isCurrent ? "outline" : "default"}
                disabled={plan.isCurrent}
                onClick={() => onSelectPlan(plan)}
              >
                {plan.isCurrent ? "Current Plan" : "Choose this plan"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
