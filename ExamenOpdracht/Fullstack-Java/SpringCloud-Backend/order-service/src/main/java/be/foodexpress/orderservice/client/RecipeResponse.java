package be.foodexpress.orderservice.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/**
 * Eigen kopie van wat order-service nodig heeft uit RecipeDto van recipe-service.
 * Bewust GEEN gedeelde klasse: zo blijven de services los van elkaar te bouwen en te wijzigen.
 * ignoreUnknown: recipe-service stuurt meer velden (allergenen, beschrijving, ...); die negeren we.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record RecipeResponse(
        Long id,
        String name,
        List<Ingredient> ingredients
) {
    /** quantity = hoeveelheid PER PERSOON, in de eenheid van het ingrediënt. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Ingredient(Long ingredientId, String name, double quantity, String unit) {
    }
}
