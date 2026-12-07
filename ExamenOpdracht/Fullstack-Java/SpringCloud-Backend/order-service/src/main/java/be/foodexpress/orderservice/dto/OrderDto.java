package be.foodexpress.orderservice.dto;

import be.foodexpress.orderservice.domain.Order;
import be.foodexpress.orderservice.domain.OrderLine;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Het contract naar de frontend (zie openapi.yaml: Order).
 * Geen entity over de lijn: wijzigt Order of OrderLine, dan blijft dit record hetzelfde.
 */
public record OrderDto(
        Long id,
        String customer,
        String status,
        int persons,
        String deliveryAddress,
        DeliverySlot deliverySlot,
        List<Line> lines,
        Instant createdAt           // → "2026-12-07T16:10:00Z"
) {

    public record DeliverySlot(
            Long id,
            LocalDate date,                                    // → "2026-12-08"
            @JsonFormat(pattern = "HH:mm") LocalTime startTime, // → "17:00"
            @JsonFormat(pattern = "HH:mm") LocalTime endTime
    ) {
    }

    public record Line(Long recipeId, String recipeName) {
    }

    public static OrderDto from(Order order) {
        return new OrderDto(
                order.getId(),
                order.getCustomer(),
                order.getStatus().name(),
                order.getPersons(),
                order.getDeliveryAddress(),
                new DeliverySlot(order.getSlotId(), order.getSlotDate(), order.getSlotStart(), order.getSlotEnd()),
                order.getLines().stream().map(OrderDto::toLine).toList(),
                order.getCreatedAt()
        );
    }

    private static Line toLine(OrderLine line) {
        return new Line(line.getRecipeId(), line.getRecipeName());
    }
}
