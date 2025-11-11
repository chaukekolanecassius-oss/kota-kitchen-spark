import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { toast } from "sonner";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  description?: string;
  category?: string;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  total: number;
  itemCount: number;
  vendorId: string | null;
  vendorName: string | null;
  vendorSlug: string | null;
}

type CartAction = 
  | { type: 'ADD_ITEM'; payload: Omit<CartItem, 'quantity'>; vendorId: string; vendorName: string; vendorSlug: string }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'CLEAR_CART' };

const initialState: CartState = {
  items: [],
  total: 0,
  itemCount: 0,
  vendorId: null,
  vendorName: null,
  vendorSlug: null,
};

const calculateTotal = (items: CartItem[]) => 
  items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

const calculateItemCount = (items: CartItem[]) => 
  items.reduce((sum, item) => sum + item.quantity, 0);

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'ADD_ITEM': {
      // Check if trying to add from different vendor
      if (state.vendorId && state.vendorId !== action.vendorId) {
        console.warn('Cannot add items from different vendors to cart');
        return state;
      }

      const existingItem = state.items.find(item => item.id === action.payload.id);
      
      let newItems;
      if (existingItem) {
        newItems = state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        newItems = [...state.items, { ...action.payload, quantity: 1 }];
      }
      
      return {
        items: newItems,
        total: calculateTotal(newItems),
        itemCount: calculateItemCount(newItems),
        vendorId: action.vendorId,
        vendorName: action.vendorName,
        vendorSlug: action.vendorSlug,
      };
    }
    
    case 'REMOVE_ITEM': {
      const newItems = state.items.filter(item => item.id !== action.payload);
      return {
        items: newItems,
        total: calculateTotal(newItems),
        itemCount: calculateItemCount(newItems),
        vendorId: newItems.length === 0 ? null : state.vendorId,
        vendorName: newItems.length === 0 ? null : state.vendorName,
        vendorSlug: newItems.length === 0 ? null : state.vendorSlug,
      };
    }
    
    case 'UPDATE_QUANTITY': {
      const newItems = state.items.map(item =>
        item.id === action.payload.id
          ? { ...item, quantity: action.payload.quantity }
          : item
      ).filter(item => item.quantity > 0);
      
      return {
        items: newItems,
        total: calculateTotal(newItems),
        itemCount: calculateItemCount(newItems),
        vendorId: newItems.length === 0 ? null : state.vendorId,
        vendorName: newItems.length === 0 ? null : state.vendorName,
        vendorSlug: newItems.length === 0 ? null : state.vendorSlug,
      };
    }
    
    case 'CLEAR_CART': {
      return initialState;
    }
    
    default:
      return state;
  }
};

interface CartContextType extends CartState {
  addItem: (item: Omit<CartItem, 'quantity'>, vendorId: string, vendorName: string, vendorSlug: string) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  canAddFromVendor: (vendorId: string) => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);

  const addItem = (item: Omit<CartItem, 'quantity'>, vendorId: string, vendorName: string, vendorSlug: string) => {
    dispatch({ type: 'ADD_ITEM', payload: item, vendorId, vendorName, vendorSlug });
    toast.success(`${item.name} added to cart!`);
  };

  const removeItem = (id: string) => {
    const item = state.items.find(item => item.id === id);
    dispatch({ type: 'REMOVE_ITEM', payload: id });
    if (item) {
      toast.success(`${item.name} removed from cart!`);
    }
  };

  const updateQuantity = (id: string, quantity: number) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } });
  };

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
  };

  const canAddFromVendor = (vendorId: string) => {
    return !state.vendorId || state.vendorId === vendorId;
  };

  return (
    <CartContext.Provider value={{
      ...state,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      canAddFromVendor,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
