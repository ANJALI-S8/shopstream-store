package com.shop;
import com.shop.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;
@RestController
public class ProductController {
  private final ProductService products; private final SearchService search;
  ProductController(ProductService p,SearchService s){products=p;search=s;}
  @GetMapping("/products") PageDto list(@RequestParam(required=false) String category,@RequestParam(required=false) String q,
      @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size){ return products.list(category,q,page,size); }
  @GetMapping("/products/{id}") ProductDto get(@PathVariable String id){ return products.get(id); }
  @GetMapping("/products/{id}/related") List<Related> related(@PathVariable String id,@RequestParam(defaultValue="SIMILAR") String type){ return products.related(id,type); }
  @PostMapping("/search/semantic") SearchResponse semantic(@Valid @RequestBody SearchRequest r){ return search.search(r.query(),r.limit()==null?10:r.limit()); }
}
