package com.shop;
import com.shop.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/orders")
public class OrderController {
  private final OrderService service;
  OrderController(OrderService s){service=s;}
  @PostMapping @ResponseStatus(HttpStatus.CREATED)
  OrderDto place(@Valid @RequestBody OrderRequest r,@RequestHeader(value="Idempotency-Key",required=false) String key){ return service.place(r,key); }
  @GetMapping("/{ref}") OrderDto get(@PathVariable String ref,@RequestParam(required=false) String email){ return service.get(ref,email); }
  @GetMapping List<OrderDto> history(@RequestParam String customerEmail){ return service.history(customerEmail); }
  @ExceptionHandler(DataIntegrityViolationException.class)
  ProblemDetail duplicate(){ return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,"Duplicate order request, please retry"); }
}
