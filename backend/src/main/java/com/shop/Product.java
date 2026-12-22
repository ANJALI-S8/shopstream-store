package com.shop;
import jakarta.persistence.*;
import java.math.BigDecimal;
@Entity @Table(name="products")
public class Product {
  @Id public String id;
  public String sku,name,shortDescription,category,tags,status;
  @Column(length=2000) public String description;
  public BigDecimal price;
  public int stock;
  String text(){ return name+". "+shortDescription+". "+description+" Tags: "+tags; }
}
