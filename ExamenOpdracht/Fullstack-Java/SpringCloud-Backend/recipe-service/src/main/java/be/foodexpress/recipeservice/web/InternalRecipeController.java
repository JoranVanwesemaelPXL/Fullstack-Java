package be.foodexpress.recipeservice.web;

import be.foodexpress.recipeservice.dto.RecipeDto;
import be.foodexpress.recipeservice.service.RecipeService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/recipes")
public class InternalRecipeController {

    private final RecipeService recipeService;

    public InternalRecipeController(RecipeService recipeService){
        this.recipeService = recipeService;
    }

    @GetMapping("/{id}")
    public RecipeDto getOne(@PathVariable Long id){
        return recipeService.findById(id);
    }
}
