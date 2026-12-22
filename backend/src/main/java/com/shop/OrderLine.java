package com.shop;
import jakarta.persistence.Embeddable;
import java.math.BigDecimal;
@Embeddable
public class OrderLine { public String productId,productName; public int quantity; public BigDecimal unitPrice; }
