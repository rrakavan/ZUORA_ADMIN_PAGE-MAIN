import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { CartPlan } from '@/types/zuora';

interface CartContextType {
  items: CartPlan[];
  addPlan: (plan: CartPlan) => void;
  removePlan: (planId: string) => void;
  clearCart: () => void;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartPlan[]>([]);

  const addPlan = (plan: CartPlan) => {
    setItems((prev) => {
      // Check if plan already exists (by productRatePlanId)
      const exists = prev.some((item) => item.productRatePlanId === plan.productRatePlanId);
      if (exists) {
        return prev; // Don't add duplicates
      }
      return [...prev, plan];
    });
  };

  const removePlan = (planId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== planId));
  };

  const clearCart = () => {
    setItems([]);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addPlan,
        removePlan,
        clearCart,
        itemCount: items.length,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}


