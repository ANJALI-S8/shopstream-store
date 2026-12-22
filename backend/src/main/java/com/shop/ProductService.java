package com.shop;
import com.shop.Dtos.*;
import java.util.List;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
@Service
public class ProductService {
  private final ProductRepository repo; private final RelatedItemsProvider related;
  ProductService(ProductRepository r,RelatedItemsProvider p){repo=r;related=p;}
  public PageDto list(String category,String q,int page,int size){
    var r=repo.find(blank(category),blank(q),PageRequest.of(Math.max(page,0),Math.min(Math.max(size,1),100),Sort.by("id")));
    return new PageDto(r.map(ProductDto::of).getContent(),r.getNumber(),r.getTotalPages(),r.getTotalElements());
  }
  public ProductDto get(String id){ return ProductDto.of(find(id)); }
  public List<Related> related(String id,String type){
    var t=type.toUpperCase();
    if(!t.equals("SIMILAR")&&!t.equals("COMPLEMENT")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"type must be SIMILAR or COMPLEMENT");
    return related.related(find(id),t);
  }
  private Product find(String id){ return repo.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found")); }
  private static String blank(String s){ return s==null||s.isBlank()?null:s; }
}
