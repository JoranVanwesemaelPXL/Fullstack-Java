package be.foodexpress.deliveryservice.web;

import be.foodexpress.deliveryservice.dto.DeliverySlotDto;
import be.foodexpress.deliveryservice.service.DeliverySlotService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/delivery-slots")
public class InternalDeliverySlotController {
    private final DeliverySlotService deliverySlotService;

    public InternalDeliverySlotController(DeliverySlotService deliverySlotService){
        this.deliverySlotService = deliverySlotService;
    }

    @GetMapping("/{id}")
    public DeliverySlotDto getOne(@PathVariable Long id){
        return deliverySlotService.findById(id);
    }


}
