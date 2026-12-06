package be.foodexpress.inventoryservice.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class StockItem {
    @Id
    private Long ingredientId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String unit;

    @Column(nullable = false)
    private double quantity;

    @Column(nullable = false)
    private double threshold;

    protected StockItem() { }

    public StockItem(Long ingredientId, String name, String unit, double quantity, double threshold) {
        this.ingredientId = ingredientId;
        this.name = name;
        this.unit = unit;
        this.quantity = quantity;
        this.threshold = threshold;
    }

    public boolean hasAtLeast(double needed) { return quantity >= needed; }
    public boolean isLow() { return quantity < threshold; }

    public Long getIngredientId() {
        return ingredientId;
    }

    public String getName() {
        return name;
    }

    public String getUnit() {
        return unit;
    }

    public double getQuantity() {
        return quantity;
    }

    public double getThreshold() {
        return threshold;
    }
}
