package be.foodexpress.inventoryservice.service;

import be.foodexpress.inventoryservice.domain.StockItem;
import be.foodexpress.inventoryservice.dto.StockCheckRequest;
import be.foodexpress.inventoryservice.dto.StockCheckResponse;
import be.foodexpress.inventoryservice.repository.StockItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@Transactional(readOnly = true)
public class StockService {

    private final StockItemRepository stockItemRepository;

    public StockService(StockItemRepository stockItemRepository){
        this.stockItemRepository = stockItemRepository;
    }

    public StockCheckResponse check(StockCheckRequest request){

        // 1. Optellen per ingrediënt. Ingredient in 2 recepten: 100 en 200 kijken of er 300 zijn.
        Map<Long, Double> needed = new LinkedHashMap<>();
        for (StockCheckRequest.Item item : request.items()) {
            needed.merge(item.ingredientId(), item.quantity(), Double::sum);
        }

        // 2. Alle voorraad in 1 query ophalen en in een Map zetten voor snelle opzoeking.
        Map<Long, StockItem> stock = new HashMap<>();
        for (StockItem item : stockItemRepository.findAllById(needed.keySet())) {
            stock.put(item.getIngredientId(), item);
        }

        // 3. Per ingrediënt vergelijken: wat nodig is tegenover wat er is.
        List<StockCheckResponse.Shortage> shortages = new ArrayList<>();
        for (Map.Entry<Long, Double> entry : needed.entrySet()) {
            Long id = entry.getKey();
            double qty = entry.getValue();
            StockItem item = stock.get(id);

            if (item == null) {
                // Onbekend ingrediënt: we hebben er niets van → tekort met 0 beschikbaar.
                shortages.add(new StockCheckResponse.Shortage(id, "ingrediënt " + id, "", qty, 0));
            } else if (!item.hasAtLeast(qty)) {
                shortages.add(new StockCheckResponse.Shortage(
                        id, item.getName(), item.getUnit(), qty, item.getQuantity()));
            }
        }

        return new StockCheckResponse(shortages.isEmpty(), shortages);
    }
}
