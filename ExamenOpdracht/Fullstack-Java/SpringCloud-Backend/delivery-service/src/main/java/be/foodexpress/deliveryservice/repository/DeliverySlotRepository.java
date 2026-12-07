package be.foodexpress.deliveryservice.repository;

import be.foodexpress.deliveryservice.domain.DeliverySlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface DeliverySlotRepository extends JpaRepository<DeliverySlot, Long> {

    List<DeliverySlot> findByDateBetweenOrderByDateAscStartTimeAsc(LocalDate from, LocalDate to);

    boolean existsByDate(LocalDate date);

    Optional<DeliverySlot> findByDateAndStartTime(LocalDate date, LocalTime startTime);
}
