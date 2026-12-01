import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { OrderStore } from '../../core/stores/order.store';
import { RecipeStore } from '../../core/stores/recipe.store';

/** US1 — Het weekmenu bekijken. */
@Component({
  selector: 'app-menu',
  imports: [RouterLink],
  templateUrl: './menu.html',
})
export class Menu implements OnInit {
  protected readonly store = inject(RecipeStore);
  protected readonly auth = inject(AuthService);
  /** US2: een klant kan vanuit het menu meteen recepten in zijn box steken. */
  protected readonly order = inject(OrderStore);

  ngOnInit(): void {
    this.store.loadWeekMenu();
  }
}
