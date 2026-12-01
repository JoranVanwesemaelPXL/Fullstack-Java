import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { DeliverySlot } from '../models/delivery-slot.model';
import { DeliverySlotService } from './delivery-slot.service';

describe('DeliverySlotService', () => {
  let service: DeliverySlotService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DeliverySlotService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('haalt de leverslots op via GET /delivery-slots', () => {
    const slots: DeliverySlot[] = [
      { id: 1, date: '2026-12-03', startTime: '17:00', endTime: '19:00', capacity: 10, available: 0 },
    ];
    let result: DeliverySlot[] | undefined;

    service.getSlots().subscribe((s) => (result = s));

    const req = http.expectOne(`${environment.apiUrl}/delivery-slots`);
    expect(req.request.method).toBe('GET');
    req.flush(slots);
    expect(result).toEqual(slots);
  });
});
