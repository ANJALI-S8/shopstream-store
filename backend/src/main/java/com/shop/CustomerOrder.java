package com.shop;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
@Entity @Table(name="orders")
public class CustomerOrder {
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
  @Column(unique=true) public String orderNumber;
  @Column(unique=true) public String idempotencyKey;
  public String customerEmail,status; public BigDecimal subtotal; public Instant createdAt;
  @ElementCollection(fetch=FetchType.EAGER) @CollectionTable(name="order_lines") public List<OrderLine> lines=new ArrayList<>();
}
