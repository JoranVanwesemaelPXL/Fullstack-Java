import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { CreateOrderRequest, Order } from '../models/order.model';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrderService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('plaatst een bestelling via POST /orders met de body uit het contract', () => {
    const request: CreateOrderRequest = {
      recipeIds: [1, 6],
      persons: 2,
      deliverySlotId: 4,
      deliveryAddress: 'Elfde-Liniestraat 24, Hasselt',
    };
    const created = { id: 12, status: 'CONFIRMED' } as Order;
    let result: Order | undefined;

    service.create(request).subscribe((o) => (result = o));

    const req = http.expectOne(`${environment.apiUrl}/orders`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(created, { status: 201, statusText: 'Created' });
    expect(result).toEqual(created);
  });
});
