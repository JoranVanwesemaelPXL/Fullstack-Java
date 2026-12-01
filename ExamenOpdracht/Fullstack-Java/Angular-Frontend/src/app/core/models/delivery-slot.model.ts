// Contract met delivery-service (zie openapi.yaml: DeliverySlot).

export interface DeliverySlot {
  id: number;
  date: string; // ISO-datum, bv. '2026-12-03'
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  capacity: number;
  available: number; // vrije plaatsen, 0 = volzet
}
