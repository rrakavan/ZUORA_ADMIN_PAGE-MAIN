import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ShoppingCart, ArrowRight } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { formatCurrency } from "@/lib/utils";

interface CartPromptProps {
  isOpen: boolean;
  onClose: () => void;
  onGoToCheckout: () => void;
  planName: string;
  planPrice: number;
  currency: string;
}

export function CartPrompt({
  isOpen,
  onClose,
  onGoToCheckout,
  planName,
  planPrice,
  currency,
}: CartPromptProps) {
  const { itemCount } = useCart();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <DialogTitle>Plan Added to Cart</DialogTitle>
          </div>
          <DialogDescription>
            <span className="font-semibold">{planName}</span> has been added to your cart.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <span className="text-sm text-muted-foreground">Cart Total</span>
            <span className="text-xl font-bold">
              {formatCurrency(planPrice, currency)}
            </span>
          </div>
          {itemCount > 1 && (
            <p className="text-sm text-muted-foreground mt-2 text-center">
              {itemCount} item{itemCount > 1 ? 's' : ''} in cart
            </p>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Continue Shopping
          </Button>
          <Button
            onClick={() => {
              onGoToCheckout();
              onClose();
            }}
            className="w-full sm:w-auto"
          >
            Go to Checkout
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


