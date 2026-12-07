package be.foodexpress.orderservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

/**
 * Synchrone voorraadcontrole bij inventory-service (US2). De case legt vast dat dit een Feign-call is:
 * we hebben het antwoord nodig om de bestelling te aanvaarden of te weigeren.
 * inventory-service antwoordt altijd 200; "niet genoeg" zit in sufficient/shortages.
 */
@FeignClient(name = "inventory-service")
public interface InventoryClient {

    @PostMapping("/internal/stock/check")
    StockCheckResponse check(@RequestBody StockCheckRequest request);
}
