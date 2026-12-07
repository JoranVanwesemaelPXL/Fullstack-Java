package be.foodexpress.deliveryservice.dto;

import be.foodexpress.deliveryservice.domain.DeliverySlot;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalDate;
import java.time.LocalTime;

public record DeliverySlotDto(Long id, LocalDate date, @JsonFormat(pattern = "HH:mm") LocalTime startTime, @JsonFormat(pattern = "HH:mm") LocalTime endTime, int capacity, int available) {

    public static DeliverySlotDto from(DeliverySlot slot){
        return new DeliverySlotDto(slot.getId(), slot.getDate(), slot.getStartTime(), slot.getEndTime(), slot.getCapacity(), slot.available());
    }
}
