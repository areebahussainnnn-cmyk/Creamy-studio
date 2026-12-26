import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartItem, FulfillmentType } from '../types/index.ts';

const CART_STORAGE_KEY = 'creamy_studio_cart_v1';
const FULFILLMENT_STORAGE_KEY = 'creamy_studio_fulfillment_v1';

interface CartContextValue {
  items: CartItem[];
  fulfillmentType: FulfillmentType;
  itemCount: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  setFulfillmentType: (type: FulfillmentType) => void;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredFulfillment(): FulfillmentType {
  try {
    const raw = window.localStorage.getItem(FULFILLMENT_STORAGE_KEY);
    return raw === 'pickup' ? 'pickup' : 'delivery';
  } catch {
    return 'delivery';
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadStoredCart);
  const [fulfillmentType, setFulfillmentTypeState] =
    useState<FulfillmentType>(loadStoredFulfillment);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FULFILLMENT_STORAGE_KEY, fulfillmentType);
    } catch {
      // ignore storage quota errors
    }
  }, [fulfillmentType]);

  const setFulfillmentType = useCallback((type: FulfillmentType) => {
    setFulfillmentTypeState(type);
  }, []);

  const addItem = useCallback((item: Omit<CartItem, 'quantity'>, quantity = 1) => {
    const safeQty = Math.max(1, Math.min(100, Math.floor(quantity)));
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.variantId === item.variantId);
      if (idx === -1) return [...prev, { ...item, quantity: safeQty }];
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        ...item,
        quantity: Math.min(100, next[idx].quantity + safeQty),
      };
      return next;
    });
    setDrawerOpen(true);
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((x) => x.variantId !== variantId);
      return prev.map((x) =>
        x.variantId === variantId
          ? { ...x, quantity: Math.min(100, Math.floor(quantity)) }
          : x
      );
    });
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((x) => x.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        fulfillmentType,
        itemCount,
        subtotal,
        drawerOpen,
        setDrawerOpen,
        setFulfillmentType,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
