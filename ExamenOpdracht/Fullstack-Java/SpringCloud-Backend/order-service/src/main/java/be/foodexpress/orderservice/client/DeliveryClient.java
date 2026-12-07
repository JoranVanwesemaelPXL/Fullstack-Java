package be.foodexpress.orderservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Synchrone controle van het leverslot bij delivery-service (US2).
 * Onbekend slot → 404 (FeignException.NotFound); vol slot → available == 0 (dat beslist order-service).
 */
@FeignClient(name = "delivery-service")
public interface DeliveryClient {

    @GetMapping("/internal/delivery-slots/{id}")
    DeliverySlotResponse getSlot(@PathVariable("id") Long id);
}
