package be.foodexpress.orderservice.domain;

import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String customer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderStatus status;

    @Column(nullable = false)
    private int persons;

    @Column(nullable = false, length = 200)
    private String deliveryAddress;

    @Column(nullable = false)
    private Long slotId;

    @Column(nullable = false)
    private LocalDate slotDate;

    @Column(nullable = false)
    private LocalTime slotStart;

    @Column(nullable = false)
    private LocalTime slotEnd;

    @Column(nullable = false)
    private Instant createdAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderLine> lines = new ArrayList<>();

    protected Order(){

    }

    public Order(String customer, int persons, String deliveryAddress, Long slotId, LocalDate slotDate, LocalTime slotStart, LocalTime slotEnd) {
        this.customer = customer;

        this.persons = persons;
        this.deliveryAddress = deliveryAddress;
        this.slotId = slotId;
        this.slotDate = slotDate;
        this.slotStart = slotStart;
        this.slotEnd = slotEnd;

        this.status = OrderStatus.PLACED;
        this.createdAt = Instant.now();
    }

    /** Houdt beide kanten van de relatie in sync (zelfde patroon als Recipe.addIngredient). */
    public void addLine(Long recipeId, String recipeName) {
        lines.add(new OrderLine(this, recipeId, recipeName));
    }

    /** De synchrone checks zijn geslaagd. */
    public void confirm() {
        this.status = OrderStatus.CONFIRMED;
    }

    public Long getId() {
        return id;
    }

    public String getCustomer() {
        return customer;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public int getPersons() {
        return persons;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public Long getSlotId() {
        return slotId;
    }

    public LocalDate getSlotDate() {
        return slotDate;
    }

    public LocalTime getSlotStart() {
        return slotStart;
    }

    public LocalTime getSlotEnd() {
        return slotEnd;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Alleen-lezen: nieuwe regels gaan altijd via addLine(), zodat line.order klopt. */
    public List<OrderLine> getLines() {
        return Collections.unmodifiableList(lines);
    }
}
