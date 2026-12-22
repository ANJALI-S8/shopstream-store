package com.shop;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
public class Dtos {
  public record ProductDto(String id,String sku,String name,String shortDescription,String description,String category,BigDecimal price,int stockLevel,List<String> tags,String status){
    static ProductDto of(Product p){ return new ProductDto(p.id,p.sku,p.name,p.shortDescription,p.description,p.category,p.price,p.stock,List.of(p.tags.split(",")),p.status); }
  }
  public record PageDto(List<ProductDto> items,int page,int totalPages,long total){}
  public record SearchRequest(@NotBlank String query,@Min(1) @Max(50) Integer limit){}
  public record Hit(String productId,String name,double score,ProductDto product){}
  public record SearchResponse(String query,String searchMode,List<Hit> results){}
  public record Related(ProductDto product,String reason){}
  public record LineRequest(@NotBlank String productId,@Min(1) @Max(999) int quantity){}
  public record OrderRequest(@NotBlank @Email String customerEmail,@NotEmpty List<@Valid LineRequest> lines){}
  public record LineDto(String productId,String productName,int quantity,BigDecimal unitPrice){}
  public record OrderDto(Long id,String orderNumber,String customerEmail,String status,BigDecimal subtotal,Instant createdAt,List<LineDto> lines){}
}
