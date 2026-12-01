import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DeliverySlot } from '../models/delivery-slot.model';

/** Praat via HttpClient met delivery-service (via de gateway). */
@Injectable({ providedIn: 'root' })
export class DeliverySlotService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/delivery-slots`;

  /** US2: de leverslots van de komende dagen, ook de volle (available = 0). */
  getSlots(): Observable<DeliverySlot[]> {
    return this.http.get<DeliverySlot[]>(this.baseUrl);
  }
}
