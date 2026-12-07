package be.foodexpress.orderservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/** Antwoord van inventory-service: is er genoeg, en zo niet, wat ontbreekt er. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record StockCheckResponse(boolean sufficient, List<Shortage> shortages) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Shortage(Long ingredientId, String name, String unit, double needed, double available) {
    }
}
