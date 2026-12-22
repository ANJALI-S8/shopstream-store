package com.shop;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
public interface ProductRepository extends JpaRepository<Product,String> {
  @Query("select p from Product p where (:c is null or p.category=:c) and (:q is null or lower(p.name) like lower(concat('%',:q,'%')) or lower(p.tags) like lower(concat('%',:q,'%')))")
  Page<Product> find(String c,String q,Pageable page);
  @Modifying(clearAutomatically=true,flushAutomatically=true)
  @Query("update Product p set p.stock=p.stock-:n where p.id=:id and p.stock>=:n and p.status='ACTIVE'")
  int reserve(String id,int n);
  @Modifying(clearAutomatically=true)
  @Query("update Product p set p.status='OUT_OF_STOCK' where p.id=:id and p.stock=0")
  void markEmpty(String id);
}
