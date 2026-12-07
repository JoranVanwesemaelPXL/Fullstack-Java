package be.foodexpress.orderservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Synchrone call naar recipe-service (US2): welke ingrediënten heeft een recept nodig?
 * Geen URL: "recipe-service" is de naam in Eureka; Spring Cloud LoadBalancer zoekt het adres op.
 * Onbekend recept → recipe-service geeft 404 → Feign gooit FeignException.NotFound.
 */
@FeignClient(name = "recipe-service")
public interface RecipeClient {

    @GetMapping("/internal/recipes/{id}")
    RecipeResponse getRecipe(@PathVariable("id") Long id);
}
