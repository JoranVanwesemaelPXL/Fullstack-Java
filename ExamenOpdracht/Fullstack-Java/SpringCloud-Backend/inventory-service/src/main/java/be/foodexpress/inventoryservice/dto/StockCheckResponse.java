package be.foodexpress.inventoryservice.dto;

import java.util.List;

public record StockCheckResponse(boolean sufficient, List<Shortage> shortages) {
    public record Shortage(Long ingredientId, String name, String unit, double needed, double available){}
}
