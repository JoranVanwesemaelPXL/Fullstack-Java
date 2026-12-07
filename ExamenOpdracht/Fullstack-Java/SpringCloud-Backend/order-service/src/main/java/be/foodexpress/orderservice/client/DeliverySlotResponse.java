package be.foodexpress.orderservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Eigen kopie van DeliverySlotDto. date komt binnen als "2026-12-08", startTime als "17:00";
 * Jackson zet beide om naar LocalDate/LocalTime (ISO-formaat, seconden zijn optioneel).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record DeliverySlotResponse(
        Long id,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        int capacity,
        int available
) {
    public boolean isFull() {
        return available <= 0;
    }
}
