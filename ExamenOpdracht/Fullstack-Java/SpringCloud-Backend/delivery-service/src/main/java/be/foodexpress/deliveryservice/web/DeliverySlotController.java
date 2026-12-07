package be.foodexpress.deliveryservice.web;

import be.foodexpress.deliveryservice.dto.DeliverySlotDto;
import be.foodexpress.deliveryservice.service.DeliverySlotService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/delivery-slots")
public class DeliverySlotController {

    private final DeliverySlotService deliverySlotService;

    public DeliverySlotController(DeliverySlotService deliverySlotService){
        this.deliverySlotService = deliverySlotService;
    }

    @GetMapping
    public List<DeliverySlotDto> getSlots(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date){
        return deliverySlotService.findSlots(date);
    }
}
