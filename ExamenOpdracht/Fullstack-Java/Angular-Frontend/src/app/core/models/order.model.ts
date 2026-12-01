// Contract met order-service (zie openapi.yaml: Order, CreateOrderRequest).

export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'IN_DELIVERY' | 'DELIVERED' | 'CANCELLED';

/** Grenzen uit de spec (CreateOrderRequest). */
export const MAX_RECIPES_PER_BOX = 5;
export const MIN_PERSONS = 1;
export const MAX_PERSONS = 6;

export interface OrderLine {
  recipeId: number;
  recipeName: string; // kopie op het moment van bestellen
}

/** Kopie van het leverslot op het moment van bestellen. */
export interface OrderDeliverySlot {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
}

export interface Order {
  id: number;
  customer: string;
  status: OrderStatus;
  persons: number;
  deliveryAddress: string;
  deliverySlot: OrderDeliverySlot;
  lines: OrderLine[];
  createdAt: string;
}

/** Body van POST /api/orders. */
export interface CreateOrderRequest {
  recipeIds: number[];
  persons: number; // geldt voor de hele box
  deliverySlotId: number;
  deliveryAddress: string;
}
