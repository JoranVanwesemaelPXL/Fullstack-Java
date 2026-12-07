package be.foodexpress.orderservice.client;

import java.util.List;

/** Body voor POST /internal/stock/check: totale hoeveelheid per ingrediënt voor deze bestelling. */
public record StockCheckRequest(List<Item> items) {

    public record Item(Long ingredientId, double quantity) {
    }
}
