package be.foodexpress.orderservice.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.List;

/**
 * Body van POST /api/orders (zie openapi.yaml: CreateOrderRequest).
 * Wie bestelt staat NIET in de body: dat komt uit de header X-User.
 * Een ongeldige body geeft 400 VALIDATION_FAILED met per veld een regel in details.
 */
public record CreateOrderRequest(

        @NotEmpty
        @Size(min = 1, max = 5)
        List<@NotNull Long> recipeIds,

        /* Geldt voor de hele box: elk recept voor dit aantal personen. */
        @NotNull
        @Min(1)
        @Max(6)
        Integer persons,

        @NotNull
        Long deliverySlotId,

        @NotBlank
        @Size(min = 5, max = 200)
        String deliveryAddress
) {

    /** Hetzelfde recept twee keer kiezen mag niet (uniqueItems in de spec). */
    @AssertTrue(message = "een recept mag maar één keer in de box zitten")
    public boolean isRecipeIdsUnique() {
        return recipeIds == null || new HashSet<>(recipeIds).size() == recipeIds.size();
    }
}
