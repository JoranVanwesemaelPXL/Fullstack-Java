import { Component, OnInit, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DeliverySlot } from '../../core/models/delivery-slot.model';
import { MAX_PERSONS, MAX_RECIPES_PER_BOX, MIN_PERSONS } from '../../core/models/order.model';
import { OrderStore } from '../../core/stores/order.store';
import { RecipeStore } from '../../core/stores/recipe.store';

interface SlotDay {
  date: string;
  slots: DeliverySlot[];
}

/** Titel per foutcode, zodat de klant meteen ziet wát er misliep. */
const ERROR_TITLES: Record<string, string> = {
  INSUFFICIENT_STOCK: 'Onvoldoende voorraad',
  SLOT_FULL: 'Dit leverslot is net volzet',
  SLOT_NOT_FOUND: 'Dit leverslot bestaat niet meer',
  RECIPE_NOT_FOUND: 'Een recept staat niet meer op het menu',
  VALIDATION_FAILED: 'Controleer je gegevens',
  FORBIDDEN: 'Enkel klanten kunnen bestellen',
  NETWORK_ERROR: 'Even geen verbinding',
  SERVICE_UNAVAILABLE: 'Bestellen lukt even niet',
};

/** US2 — Een box samenstellen en bestellen. */
@Component({
  selector: 'app-new-order',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './new-order.html',
})
export class NewOrder implements OnInit {
  protected readonly recipes = inject(RecipeStore);
  protected readonly order = inject(OrderStore);

  protected readonly maxRecipes = MAX_RECIPES_PER_BOX;
  protected readonly personOptions = Array.from(
    { length: MAX_PERSONS - MIN_PERSONS + 1 },
    (_, i) => MIN_PERSONS + i,
  );

  protected readonly address = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(5), Validators.maxLength(200)],
  });

  /** De gekozen recepten, in de volgorde van het menu. */
  protected readonly selectedRecipes = computed(() =>
    this.recipes.recipes().filter((r) => this.order.recipeIds().includes(r.id)),
  );

  /** Slots gegroepeerd per dag, voor de weergave. */
  protected readonly slotDays = computed<SlotDay[]>(() => {
    const days = new Map<string, DeliverySlot[]>();
    for (const slot of this.order.slots()) {
      days.set(slot.date, [...(days.get(slot.date) ?? []), slot]);
    }
    return [...days.entries()].map(([date, slots]) => ({ date, slots }));
  });

  protected readonly errorTitle = computed(() => {
    const error = this.order.submitError();
    return error ? (ERROR_TITLES[error.code] ?? 'Bestellen is niet gelukt') : '';
  });

  ngOnInit(): void {
    // Een bevestiging hoort bij het moment van bestellen; kom je later terug, dan start je een nieuwe box.
    this.order.dismissConfirmation();
    if (this.recipes.recipes().length === 0) {
      this.recipes.loadWeekMenu();
    }
    this.order.loadSlots();
  }

  protected async submit(): Promise<void> {
    if (this.address.invalid) {
      this.address.markAsTouched();
      return;
    }
    const ok = await this.order.placeOrder(this.address.value);
    if (ok) {
      this.address.reset();
    }
  }

  /** '2026-12-03' → 'donderdag 3 december' */
  protected formatDate(date: string): string {
    return new Date(date + 'T00:00:00').toLocaleDateString('nl-BE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }
}
