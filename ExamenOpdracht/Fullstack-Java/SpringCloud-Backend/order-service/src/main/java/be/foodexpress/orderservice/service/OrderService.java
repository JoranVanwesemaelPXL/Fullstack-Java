package be.foodexpress.orderservice.service;

import be.foodexpress.orderservice.client.*;
import be.foodexpress.orderservice.domain.Order;
import be.foodexpress.orderservice.dto.CreateOrderRequest;
import be.foodexpress.orderservice.dto.OrderDto;
import be.foodexpress.orderservice.exception.ApiException;
import be.foodexpress.orderservice.repository.OrderRepository;
import feign.FeignException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final RecipeClient recipeClient;
    private final InventoryClient inventoryClient;
    private final DeliveryClient deliveryClient;


    public OrderService(OrderRepository orderRepository, RecipeClient recipeClient, InventoryClient inventoryClient, DeliveryClient deliveryClient){
        this.orderRepository = orderRepository;
        this.recipeClient = recipeClient;
        this.inventoryClient = inventoryClient;
        this.deliveryClient = deliveryClient;
    }

    private RecipeResponse fetchRecipe(Long id){
        try {

            return recipeClient.getRecipe(id);

        } catch (FeignException.NotFound e) {
            throw ApiException.notFound("RECIPE_NOT_FOUND", "Recept " + id + " bestaat niet.");
        }
    }

    private DeliverySlotResponse fetchSlot(Long id){
        try {

            return deliveryClient.getSlot(id);

        } catch (FeignException.NotFound e){
            throw ApiException.notFound("SLOT_NOT_FOUND", "Slot " + id + " bestaat niet.");
        }
    }

    public OrderDto placeOrder(String customer, CreateOrderRequest request){

        List<RecipeResponse> recipes = new ArrayList<>();
        for (Long recipeId : request.recipeIds()) {
            recipes.add(fetchRecipe(recipeId));
        }

        Map<Long, Double> needed = new LinkedHashMap<>();
        for (RecipeResponse recipe : recipes) {
            for (RecipeResponse.Ingredient ing : recipe.ingredients()) {
                needed.merge(ing.ingredientId(), ing.quantity() * request.persons(), Double::sum);
            }
        }

        List<StockCheckRequest.Item> items = new ArrayList<>();
        for (Map.Entry<Long, Double> entry : needed.entrySet()) {
            items.add(new StockCheckRequest.Item(entry.getKey(), entry.getValue()));
        }

        StockCheckRequest stockRequest = new StockCheckRequest(items);

        StockCheckResponse stock = inventoryClient.check(stockRequest);

        if (!stock.sufficient()) {
            List<String> details = new ArrayList<>();
            for (StockCheckResponse.Shortage s : stock.shortages()) {
                details.add(String.format("%s: nodig %.0f %s, beschikbaar %.0f %s",
                        s.name(), s.needed(), s.unit(), s.available(), s.unit()));
            }
            throw ApiException.conflict("INSUFFICIENT_STOCK",
                    "Onvoldoende voorraad voor deze bestelling.", details);
        }

        DeliverySlotResponse slot = fetchSlot(request.deliverySlotId());

        if (slot.isFull()){
            throw ApiException.conflict("SLOT_FULL", "Dit leverslot is volzet.");
        }

        Order order = new Order(customer, request.persons(), request.deliveryAddress().trim(),
                slot.id(), slot.date(), slot.startTime(), slot.endTime());
        for (RecipeResponse recipe : recipes) {
            order.addLine(recipe.id(), recipe.name());
        }
        order.confirm();
        Order saved = orderRepository.save(order);
// TODO week 13: order.confirmed publiceren (reserveren, inplannen, verwittigen gebeurt async)
        return OrderDto.from(saved);

    }


}
