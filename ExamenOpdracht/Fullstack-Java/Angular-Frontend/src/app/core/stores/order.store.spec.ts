import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { DeliverySlot } from '../models/delivery-slot.model';
import { MAX_RECIPES_PER_BOX, Order } from '../models/order.model';
import { DeliverySlotService } from '../services/delivery-slot.service';
import { OrderService } from '../services/order.service';
import { OrderStore } from './order.store';

const SLOTS: DeliverySlot[] = [
  { id: 1, date: '2026-12-03', startTime: '17:00', endTime: '19:00', capacity: 10, available: 0 },
  { id: 2, date: '2026-12-03', startTime: '19:00', endTime: '21:00', capacity: 10, available: 4 },
];

const ORDER: Order = {
  id: 12,
  customer: 'jan',
  status: 'CONFIRMED',
  persons: 2,
  deliveryAddress: 'Elfde-Liniestraat 24, Hasselt',
  deliverySlot: { id: 2, date: '2026-12-03', startTime: '19:00', endTime: '21:00' },
  lines: [{ recipeId: 1, recipeName: 'Risotto' }],
  createdAt: '2026-12-01T14:00:00Z',
};

/** Een HTTP-fout zoals de backend ze teruggeeft (ApiError in de body). */
function httpError(status: number, code: string, details: string[] = []) {
  return new HttpErrorResponse({
    status,
    error: { status, code, message: `fout ${code}`, details, timestamp: '' },
  });
}

describe('OrderStore', () => {
  let store: InstanceType<typeof OrderStore>;
  let orderService: { create: ReturnType<typeof vi.fn> };
  let slotService: { getSlots: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    orderService = { create: vi.fn() };
    slotService = { getSlots: vi.fn(() => of(SLOTS)) };
    TestBed.configureTestingModule({
      providers: [
        { provide: OrderService, useValue: orderService },
        { provide: DeliverySlotService, useValue: slotService },
      ],
    });
    store = TestBed.inject(OrderStore);
  });

  describe('box samenstellen', () => {
    it('voegt een recept toe en haalt het weer weg', () => {
      store.toggleRecipe(1);
      expect(store.recipeIds()).toEqual([1]);
      expect(store.isSelected(1)).toBe(true);

      store.toggleRecipe(1);
      expect(store.recipeIds()).toEqual([]);
    });

    it(`laat niet meer dan ${MAX_RECIPES_PER_BOX} recepten toe`, () => {
      for (let id = 1; id <= MAX_RECIPES_PER_BOX + 2; id++) store.toggleRecipe(id);
      expect(store.selectedCount()).toBe(MAX_RECIPES_PER_BOX);
      expect(store.boxIsFull()).toBe(true);
    });

    it('houdt het aantal personen tussen 1 en 6', () => {
      store.setPersons(9);
      expect(store.persons()).toBe(6);
      store.setPersons(0);
      expect(store.persons()).toBe(1);
      store.setPersons(4);
      expect(store.persons()).toBe(4);
    });
  });

  describe('leverslots', () => {
    it('laadt de slots', async () => {
      await store.loadSlots();
      expect(store.slots()).toEqual(SLOTS);
      expect(store.slotsLoading()).toBe(false);
    });

    it('laat geen vol slot kiezen', async () => {
      await store.loadSlots();
      store.selectSlot(1);
      expect(store.slotId()).toBeNull();

      store.selectSlot(2);
      expect(store.slotId()).toBe(2);
      expect(store.selectedSlot()?.startTime).toBe('19:00');
    });

    it('bewaart een leesbare fout als de slots niet laden', async () => {
      slotService.getSlots.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
      await store.loadSlots();
      expect(store.slotsError()).toContain('niet bereikbaar');
    });
  });

  describe('bestellen', () => {
    beforeEach(async () => {
      await store.loadSlots();
      store.toggleRecipe(1);
      store.setPersons(2);
      store.selectSlot(2);
    });

    it('is pas klaar om te bestellen met een recept en een slot', () => {
      expect(store.readyToOrder()).toBe(true);
      store.toggleRecipe(1);
      expect(store.readyToOrder()).toBe(false);
    });

    it('stuurt het contract door en toont de bevestiging', async () => {
      orderService.create.mockReturnValue(of(ORDER));

      const ok = await store.placeOrder('  Elfde-Liniestraat 24, Hasselt ');

      expect(ok).toBe(true);
      expect(orderService.create).toHaveBeenCalledWith({
        recipeIds: [1],
        persons: 2,
        deliverySlotId: 2,
        deliveryAddress: 'Elfde-Liniestraat 24, Hasselt',
      });
      expect(store.placedOrder()).toEqual(ORDER);
      expect(store.recipeIds()).toEqual([]); // box is leeg na het bestellen
      expect(store.submitting()).toBe(false);
    });

    it('toont een tekort aan voorraad meteen (409 INSUFFICIENT_STOCK)', async () => {
      orderService.create.mockReturnValue(
        throwError(() => httpError(409, 'INSUFFICIENT_STOCK', ['arborio: nodig 270 g, beschikbaar 200 g'])),
      );

      const ok = await store.placeOrder('Elfde-Liniestraat 24');

      expect(ok).toBe(false);
      expect(store.submitError()?.code).toBe('INSUFFICIENT_STOCK');
      expect(store.submitError()?.details).toEqual(['arborio: nodig 270 g, beschikbaar 200 g']);
      expect(store.recipeIds()).toEqual([1]); // keuze blijft staan zodat de klant kan bijsturen
    });

    it('wist het slot en herlaadt de slots bij 409 SLOT_FULL', async () => {
      orderService.create.mockReturnValue(throwError(() => httpError(409, 'SLOT_FULL')));
      slotService.getSlots.mockClear();

      await store.placeOrder('Elfde-Liniestraat 24');

      expect(store.submitError()?.code).toBe('SLOT_FULL');
      expect(store.slotId()).toBeNull();
      expect(slotService.getSlots).toHaveBeenCalled();
    });

    it('doet niets zonder slot', async () => {
      store.startNewBox();
      const ok = await store.placeOrder('Elfde-Liniestraat 24');
      expect(ok).toBe(false);
      expect(orderService.create).not.toHaveBeenCalled();
    });

    it('toont de bevestiging van een vorige gebruiker niet aan de volgende', async () => {
      const auth = TestBed.inject(AuthService);
      auth.login('jan', 'KLANT');
      TestBed.tick(); // inloggen = andere gebruiker → box leeg; daarom opnieuw kiezen
      store.toggleRecipe(1);
      store.selectSlot(2);
      orderService.create.mockReturnValue(of(ORDER));
      await store.placeOrder('Elfde-Liniestraat 24');
      store.toggleRecipe(3);
      expect(store.placedOrder()).not.toBeNull();

      auth.logout();
      auth.login('piet', 'KLANT');
      TestBed.tick(); // laat het effect lopen

      expect(store.placedOrder()).toBeNull();
      expect(store.recipeIds()).toEqual([]);
      expect(store.slots()).toEqual(SLOTS); // slots zijn voor iedereen dezelfde
    });

    it('verbergt een oude bevestiging maar houdt nieuw gekozen recepten', async () => {
      orderService.create.mockReturnValue(of(ORDER));
      await store.placeOrder('Elfde-Liniestraat 24');
      store.toggleRecipe(5);

      store.dismissConfirmation();

      expect(store.placedOrder()).toBeNull();
      expect(store.recipeIds()).toEqual([5]);
    });

    it('begint na de bevestiging opnieuw met een lege box', async () => {
      orderService.create.mockReturnValue(of(ORDER));
      await store.placeOrder('Elfde-Liniestraat 24');

      store.startNewBox();

      expect(store.placedOrder()).toBeNull();
      expect(store.submitError()).toBeNull();
    });
  });
});
