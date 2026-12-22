package com.shop;
import com.shop.Dtos.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
@Service
public class OrderService {
  private final OrderRepository orders; private final ProductRepository products;
  OrderService(OrderRepository o,ProductRepository p){orders=o;products=p;}

  @Transactional
  public OrderDto place(OrderRequest req,String key){
    var email=req.customerEmail().trim().toLowerCase();
    if(key!=null){
      var old=orders.findByIdempotencyKey(key);
      if(old.isPresent()){
        if(!old.get().customerEmail.equals(email)) throw error(HttpStatus.CONFLICT,"Idempotency key already used");
        return dto(old.get());
      }
    }
    var qty=new TreeMap<String,Integer>();
    req.lines().forEach(l->qty.merge(l.productId(),l.quantity(),Integer::sum));
    var order=new CustomerOrder();
    order.subtotal=BigDecimal.ZERO;
    for(var e:qty.entrySet()){
      var p=products.findById(e.getKey()).orElseThrow(()->error(HttpStatus.NOT_FOUND,"Unknown product "+e.getKey()));
      var line=new OrderLine();
      line.productId=p.id; line.productName=p.name; line.unitPrice=p.price; line.quantity=e.getValue();
      if(products.reserve(p.id,line.quantity)==0) throw error(HttpStatus.CONFLICT,"Insufficient stock for "+p.name);
      products.markEmpty(p.id);
      order.lines.add(line);
      order.subtotal=order.subtotal.add(line.unitPrice.multiply(BigDecimal.valueOf(line.quantity)));
    }
    order.customerEmail=email; order.status="PLACED"; order.createdAt=Instant.now(); order.idempotencyKey=key;
    order.orderNumber="ORD-"+UUID.randomUUID().toString().substring(0,8).toUpperCase();
    return dto(orders.save(order));
  }
  @Transactional(readOnly=true)
  public OrderDto get(String ref,String email){
    var found=ref.matches("\\d{1,18}")?orders.findById(Long.parseLong(ref)):orders.findByOrderNumber(ref.toUpperCase());
    return found.filter(o->email==null||o.customerEmail.equalsIgnoreCase(email.trim())).map(this::dto)
      .orElseThrow(()->error(HttpStatus.NOT_FOUND,"Order not found"));
  }
  @Transactional(readOnly=true)
  public List<OrderDto> history(String email){ return orders.findByCustomerEmailOrderByCreatedAtDesc(email.trim().toLowerCase()).stream().map(this::dto).toList(); }

  private OrderDto dto(CustomerOrder o){
    return new OrderDto(o.id,o.orderNumber,o.customerEmail,o.status,o.subtotal,o.createdAt,
      o.lines.stream().map(l->new LineDto(l.productId,l.productName,l.quantity,l.unitPrice)).toList());
  }
  private static ResponseStatusException error(HttpStatus s,String m){ return new ResponseStatusException(s,m); }
}
