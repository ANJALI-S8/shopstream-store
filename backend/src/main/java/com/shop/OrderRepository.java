package com.shop;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface OrderRepository extends JpaRepository<CustomerOrder,Long> {
  Optional<CustomerOrder> findByOrderNumber(String n);
  Optional<CustomerOrder> findByIdempotencyKey(String k);
  List<CustomerOrder> findByCustomerEmailOrderByCreatedAtDesc(String email);
}
