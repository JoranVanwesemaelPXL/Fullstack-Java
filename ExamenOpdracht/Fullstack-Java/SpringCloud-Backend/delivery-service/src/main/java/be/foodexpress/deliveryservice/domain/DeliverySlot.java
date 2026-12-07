package be.foodexpress.deliveryservice.domain;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"date", "startTime"}))
public class DeliverySlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDate date;

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private LocalTime endTime;

    @Column(nullable = false)
    private int capacity; //Hoeveelhedi bestellingen er in dit slot passen.

    @Column(nullable = false)
    private int booked; //Hoeveel er al zijn ingepland.

    protected DeliverySlot(){

    }

    public DeliverySlot(LocalDate date, LocalTime startTime, LocalTime endTime, int capacity, int booked){
        this.date = date;
        this.startTime = startTime;
        this.endTime = endTime;
        this.capacity = capacity;
        this.booked = booked;
    }

    public int available(){return capacity - booked;}

    public boolean isFull(){return available() <= 0;}

    /**
     * Plant één bestelling in dit slot.
     * Nu enkel gebruikt door de DemoDataSeeder; in week 13 roept de consumer van order.confirmed dit op.
     */
    public void book() {
        if (isFull()) {
            throw new IllegalStateException("Leverslot " + id + " is al volzet.");
        }
        booked++;
    }

    public Long getId() {
        return id;
    }

    public LocalDate getDate() {
        return date;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public int getCapacity() {
        return capacity;
    }

    public int getBooked() {
        return booked;
    }
}
