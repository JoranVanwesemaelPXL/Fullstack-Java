import { computed, effect, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiError, toApiError } from '../models/api-error.model';
import { DeliverySlot } from '../models/delivery-slot.model';
import { MAX_PERSONS, MAX_RECIPES_PER_BOX, MIN_PERSONS, Order } from '../models/order.model';
import { DeliverySlotService } from '../services/delivery-slot.service';
import { OrderService } from '../services/order.service';

interface OrderState {
  // De box die de klant aan het samenstellen is
  recipeIds: number[];
  persons: number;
  slotId: number | null;

  // Leverslots
  slots: DeliverySlot[];
  slotsLoading: boolean;
  slotsError: string | null;

  // Bestellen
  submitting: boolean;
  submitError: ApiError | null;
  placedOrder: Order | null; // de laatst geplaatste bestelling (voor de bevestiging)
}

/** Alles wat bij één gebruiker hoort. De leverslots zijn voor iedereen dezelfde en blijven staan. */
const emptyBox: Pick<OrderState, 'recipeIds' | 'persons' | 'slotId' | 'submitting' | 'submitError' | 'placedOrder'> = {
  recipeIds: [],
  persons: 2,
  slotId: null,
  submitting: false,
  submitError: null,
  placedOrder: null,
};

const initialState: OrderState = {
  recipeIds: [],
  persons: 2,
  slotId: null,
  slots: [],
  slotsLoading: false,
  slotsError: null,
  submitting: false,
  submitError: null,
  placedOrder: null,
};

/**
 * Bewaart de toestand van US2: de box in opbouw, de leverslots en het resultaat van het bestellen.
 * providedIn: 'root' → de keuze blijft bewaard als de klant tussen menu en bestelpagina wisselt.
 * Omdat de store zo lang leeft als de app, maken we hem leeg zodra een andere gebruiker inlogt
 * of iemand uitlogt (zie withHooks): de box en de bevestiging horen bij één gebruiker.
 * De store gebruikt OrderService en DeliverySlotService om met de backend te praten.
 */
export const OrderStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),

  withComputed(({ recipeIds, slotId, slots, submitting }) => ({
    selectedCount: computed(() => recipeIds().length),
    boxIsFull: computed(() => recipeIds().length >= MAX_RECIPES_PER_BOX),
    selectedSlot: computed(() => slots().find((s) => s.id === slotId()) ?? null),
    /** Alles gekozen wat de backend nodig heeft (het adres valideert het formulier). */
    readyToOrder: computed(() => recipeIds().length > 0 && slotId() !== null && !submitting()),
  })),

  withMethods(
    (store, orderService = inject(OrderService), slotService = inject(DeliverySlotService)) => {
      async function loadSlots(): Promise<void> {
        patchState(store, { slotsLoading: true, slotsError: null });
        try {
          const slots = await firstValueFrom(slotService.getSlots());
          // Is het gekozen slot intussen vol of verdwenen, dan valt de keuze weg.
          const stillValid = slots.some((s) => s.id === store.slotId() && s.available > 0);
          patchState(store, { slots, slotsLoading: false, slotId: stillValid ? store.slotId() : null });
        } catch (e) {
          patchState(store, { slotsLoading: false, slotsError: toApiError(e).message });
        }
      }

      return {
        loadSlots,

        isSelected(recipeId: number): boolean {
          return store.recipeIds().includes(recipeId);
        },

        /** Voegt een recept toe of haalt het weg. Meer dan MAX_RECIPES_PER_BOX kan niet. */
        toggleRecipe(recipeId: number): void {
          const current = store.recipeIds();
          if (current.includes(recipeId)) {
            patchState(store, { recipeIds: current.filter((id) => id !== recipeId), submitError: null });
          } else if (current.length < MAX_RECIPES_PER_BOX) {
            patchState(store, { recipeIds: [...current, recipeId], submitError: null });
          }
        },

        setPersons(persons: number): void {
          const clamped = Math.min(MAX_PERSONS, Math.max(MIN_PERSONS, Math.round(persons)));
          patchState(store, { persons: clamped, submitError: null });
        },

        /** Een vol slot kan je niet kiezen. */
        selectSlot(slotId: number): void {
          const slot = store.slots().find((s) => s.id === slotId);
          if (slot && slot.available > 0) {
            patchState(store, { slotId, submitError: null });
          }
        },

        /**
         * Plaatst de bestelling. Geeft true terug als het gelukt is.
         * De backend controleert voorraad en slot synchroon; een 409 tonen we meteen aan de klant.
         */
        async placeOrder(deliveryAddress: string): Promise<boolean> {
          const slotId = store.slotId();
          if (store.recipeIds().length === 0 || slotId === null) {
            return false;
          }
          patchState(store, { submitting: true, submitError: null });
          try {
            const order = await firstValueFrom(
              orderService.create({
                recipeIds: store.recipeIds(),
                persons: store.persons(),
                deliverySlotId: slotId,
                deliveryAddress: deliveryAddress.trim(),
              }),
            );
            patchState(store, { submitting: false, placedOrder: order, recipeIds: [], slotId: null });
            void loadSlots(); // vrije plaatsen zijn veranderd
            return true;
          } catch (e) {
            const error = toApiError(e);
            patchState(store, { submitting: false, submitError: error });
            if (error.code === 'SLOT_FULL' || error.code === 'SLOT_NOT_FOUND') {
              patchState(store, { slotId: null });
              void loadSlots(); // toon meteen welke slots wél nog vrij zijn
            }
            return false;
          }
        },

        /** Na de bevestiging: opnieuw beginnen met een lege box. */
        startNewBox(): void {
          patchState(store, { placedOrder: null, submitError: null, recipeIds: [], slotId: null });
        },

        /**
         * Bij het (opnieuw) openen van de bestelpagina: de vorige bevestiging of fout niet meer tonen.
         * De gekozen recepten blijven staan (die kan de klant net in het menu gekozen hebben).
         */
        dismissConfirmation(): void {
          patchState(store, { placedOrder: null, submitError: null });
        },

        /** Alles van de huidige gebruiker wissen (de leverslots blijven). */
        resetForUser(): void {
          patchState(store, emptyBox);
        },

        clearError(): void {
          patchState(store, { submitError: null });
        },
      };
    },
  ),

  withHooks((store, auth = inject(AuthService)) => ({
    onInit(): void {
      // Wisselt de ingelogde gebruiker (uitloggen, of inloggen als iemand anders),
      // dan hoort de box van de vorige gebruiker niet meer zichtbaar te zijn.
      let previousUser = auth.user()?.username ?? null;
      effect(() => {
        const currentUser = auth.user()?.username ?? null;
        if (currentUser !== previousUser) {
          previousUser = currentUser;
          store.resetForUser();
        }
      });
    },
  })),
);
