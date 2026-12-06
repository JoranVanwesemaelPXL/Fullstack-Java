package be.foodexpress.inventoryservice.web;

import be.foodexpress.inventoryservice.dto.StockCheckRequest;
import be.foodexpress.inventoryservice.dto.StockCheckResponse;
import be.foodexpress.inventoryservice.service.StockService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/stock")
public class InternalStockController {

    private final StockService stockService;

    public InternalStockController(StockService stockService){
        this.stockService = stockService;
    }

    @PostMapping("/check")
    public StockCheckResponse check(@Valid @RequestBody StockCheckRequest request){
        return stockService.check(request);
    }
}
