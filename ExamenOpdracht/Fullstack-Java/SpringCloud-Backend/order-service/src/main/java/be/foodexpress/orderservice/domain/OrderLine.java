package be.foodexpress.orderservice.domain;

import jakarta.persistence.*;

/** Eén gekozen recept in een bestelling. Wordt enkel aangemaakt via Order.addLine(). */
@Entity
public class OrderLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    /** Verwijzing naar recipe-service, enkel via id (geen foreign key over services heen). */
    @Column(nullable = false)
    private Long recipeId;

    /** Kopie van de naam op het moment van bestellen. */
    @Column(nullable = false)
    private String recipeName;

    protected OrderLine() {
        // voor JPA
    }

    /** Package-private: enkel Order.addLine() maakt regels aan. */
    OrderLine(Order order, Long recipeId, String recipeName) {
        this.order = order;
        this.recipeId = recipeId;
        this.recipeName = recipeName;
    }

    public Long getId() {
        return id;
    }

    public Order getOrder() {
        return order;
    }

    public Long getRecipeId() {
        return recipeId;
    }

    public String getRecipeName() {
        return recipeName;
    }
}
