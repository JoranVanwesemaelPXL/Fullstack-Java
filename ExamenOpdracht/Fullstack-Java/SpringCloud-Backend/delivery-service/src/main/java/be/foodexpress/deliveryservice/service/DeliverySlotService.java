package be.foodexpress.deliveryservice.service;

import be.foodexpress.deliveryservice.dto.DeliverySlotDto;
import be.foodexpress.deliveryservice.exception.ApiException;
import be.foodexpress.deliveryservice.repository.DeliverySlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class DeliverySlotService {

    private final DeliverySlotRepository deliverySlotRepository;

    public DeliverySlotService(DeliverySlotRepository deliverySlotRepository){
        this.deliverySlotRepository = deliverySlotRepository;
    }

    public List<DeliverySlotDto> findSlots(LocalDate date){
        LocalDate from = (date == null) ? LocalDate.now() : date;
        LocalDate to = (date == null) ? from.plusDays(7) : date;

        return deliverySlotRepository.findByDateBetweenOrderByDateAscStartTimeAsc(from, to).stream().map(DeliverySlotDto::from).toList();
    }

    public DeliverySlotDto findById(Long id){
        return deliverySlotRepository.findById(id).map(DeliverySlotDto::from).orElseThrow(()-> ApiException.notFound("SLOT_NOT_FOUND", "Leverslot " + id + " bestaat niet."));
    }
}
