package be.foodexpress.deliveryservice.config;

import be.foodexpress.deliveryservice.domain.DeliverySlot;
import be.foodexpress.deliveryservice.repository.DeliverySlotRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Vult de leverslots bij het opstarten.
 *
 * - Per dag (morgen t.e.m. over DAYS_AHEAD dagen): bestaat die dag nog niet, dan komen er twee
 *   slots bij (17–19 u en 19–21 u). Zo zijn er na een herstart op een latere dag altijd slots
 *   voor de komende week, zonder dubbels (zie ook de unique constraint op date + startTime).
 * - Demo: het slot van MORGEN 17–19 u is altijd volzet, zodat je SLOT_FULL (409) kan tonen.
 *   Dat controleren we bij elke start opnieuw, want "morgen" schuift elke dag op.
 */
@Component
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private static final int DAYS_AHEAD = 6;
    private static final int CAPACITY = 10;
    private static final LocalTime FULL_SLOT_START = LocalTime.of(17, 0);

    /** De vaste tijdsloten per dag: {begin, einde}. */
    private static final LocalTime[][] TIME_WINDOWS = {
            {LocalTime.of(17, 0), LocalTime.of(19, 0)},
            {LocalTime.of(19, 0), LocalTime.of(21, 0)},
    };

    private final DeliverySlotRepository deliverySlotRepository;

    public DemoDataSeeder(DeliverySlotRepository deliverySlotRepository) {
        this.deliverySlotRepository = deliverySlotRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        LocalDate tomorrow = LocalDate.now().plusDays(1);

        List<DeliverySlot> newSlots = new ArrayList<>();
        for (int i = 0; i < DAYS_AHEAD; i++) {
            LocalDate day = tomorrow.plusDays(i);
            if (!deliverySlotRepository.existsByDate(day)) {
                newSlots.addAll(slotsFor(day));
            }
        }
        deliverySlotRepository.saveAll(newSlots);
        if (!newSlots.isEmpty()) {
            log.info("{} leverslots aangemaakt", newSlots.size());
        }

        makeFullForDemo(tomorrow);
    }

    /** De slots van één dag, met een paar boekingen zodat "nog 8 vrij" er realistisch uitziet. */
    private static List<DeliverySlot> slotsFor(LocalDate day) {
        List<DeliverySlot> slots = new ArrayList<>();
        for (LocalTime[] window : TIME_WINDOWS) {
            int alreadyBooked = 1 + (day.getDayOfMonth() + window[0].getHour()) % 4; // 1..4, wisselt per dag
            slots.add(new DeliverySlot(day, window[0], window[1], CAPACITY, alreadyBooked));
        }
        return slots;
    }

    /**
     * Zorgt dat morgen 17–19 u volzet is. Geen setter: we boeken het slot vol via book(),
     * dezelfde domeinmethode die later de consumer van order.confirmed gebruikt.
     * De transactie van run() bewaart de wijziging (dirty checking, geen save() nodig).
     */
    private void makeFullForDemo(LocalDate tomorrow) {
        deliverySlotRepository.findByDateAndStartTime(tomorrow, FULL_SLOT_START).ifPresent(slot -> {
            while (!slot.isFull()) {
                slot.book();
            }
        });
    }
}
