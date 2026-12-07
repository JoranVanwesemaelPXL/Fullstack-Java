package be.foodexpress.orderservice.web;

import be.foodexpress.orderservice.domain.Order;
import be.foodexpress.orderservice.domain.OrderLine;
import be.foodexpress.orderservice.dto.CreateOrderRequest;
import be.foodexpress.orderservice.dto.OrderDto;
import be.foodexpress.orderservice.exception.ApiException;
import be.foodexpress.orderservice.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;

@RestController
@RequestMapping("/api/orders")
public class OrdersController {

    private final OrderService orderService;

    public OrdersController(OrderService orderService){
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<OrderDto> placeOrder(@RequestHeader(value = UserHeaders.USER, required = false) String user, @RequestHeader(value = UserHeaders.ROLE, required = false) String role, @Valid @RequestBody CreateOrderRequest request){

        UserHeaders.requireRole(role, UserHeaders.KLANT);
        if (user == null || user.isBlank()) {
            throw ApiException.forbidden("Header X-User ontbreekt.");
        }

        OrderDto created = orderService.placeOrder(user.trim(), request);

        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }
}
