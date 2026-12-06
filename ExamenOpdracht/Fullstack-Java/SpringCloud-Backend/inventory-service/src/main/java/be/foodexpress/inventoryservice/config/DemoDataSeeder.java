package be.foodexpress.inventoryservice.config;

import be.foodexpress.inventoryservice.domain.StockItem;
import be.foodexpress.inventoryservice.repository.StockItemRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Vult de voorraad bij het opstarten (enkel als de tabel nog leeg is).
 *
 * De id's, namen en eenheden komen exact overeen met de ingrediëntencatalogus van
 * recipe-service (DemoDataSeeder daar, id 1..21). We delen geen tabel: inventory-service
 * verwijst enkel via hetzelfde ingredientId.
 *
 * Bewuste demodata:
 * - arborio: 200 g → risotto voor 2 personen (180 g) lukt, voor 3 personen (270 g) niet (409 INSUFFICIENT_STOCK).
 * - parmezaan en naan: onder hun drempel → tonen bij "bijna op" (US4).
 */
@Component
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    /** Standaard voorraad en drempel per eenheid. */
    private static final double PLENTY_WEIGHT = 10_000;   // g of ml
    private static final double THRESHOLD_WEIGHT = 1_000; // g of ml
    private static final double PLENTY_PIECES = 200;      // stuk
    private static final double THRESHOLD_PIECES = 20;    // stuk

    private final StockItemRepository stockItemRepository;

    public DemoDataSeeder(StockItemRepository stockItemRepository) {
        this.stockItemRepository = stockItemRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (stockItemRepository.count() > 0) {
            return;
        }
        stockItemRepository.saveAll(demoStock());
        log.info("Voorraad aangemaakt voor {} ingrediënten", stockItemRepository.count());
    }

    private static List<StockItem> demoStock() {
        return List.of(
                item(1L, "arborio", "g", 200),               // bewust laag: zie javadoc
                item(2L, "champignons", "g"),
                item(3L, "parmezaan", "g", 400),             // onder de drempel (US4)
                item(4L, "groentebouillon", "ml"),
                item(5L, "kipfilet", "g"),
                item(6L, "kokosmelk", "ml"),
                item(7L, "groene currypasta", "g"),
                item(8L, "sojasaus", "ml"),
                item(9L, "jasmijnrijst", "g"),
                item(10L, "volkoren penne", "g"),
                item(11L, "basilicumpesto", "g"),
                item(12L, "kerstomaatjes", "g"),
                item(13L, "zalmfilet", "g"),
                item(14L, "zoete aardappel", "g"),
                item(15L, "griekse yoghurt", "g"),
                item(16L, "rode linzen", "g"),
                item(17L, "naan", "stuk", 12),               // onder de drempel (US4)
                item(18L, "mosterdzaad", "g"),
                item(19L, "quinoa", "g"),
                item(20L, "falafel", "stuk"),
                item(21L, "hummus", "g")
        );
    }

    /** Ingrediënt met de standaard (ruime) voorraad voor zijn eenheid. */
    private static StockItem item(Long id, String name, String unit) {
        return item(id, name, unit, isPieces(unit) ? PLENTY_PIECES : PLENTY_WEIGHT);
    }

    /** Ingrediënt met een gekozen voorraad; de drempel hangt af van de eenheid. */
    private static StockItem item(Long id, String name, String unit, double quantity) {
        double threshold = isPieces(unit) ? THRESHOLD_PIECES : THRESHOLD_WEIGHT;
        return new StockItem(id, name, unit, quantity, threshold);
    }

    private static boolean isPieces(String unit) {
        return "stuk".equals(unit);
    }
}
