package com.shop;
import com.shop.Dtos.*;
import java.util.*;
import org.springframework.stereotype.Component;
@Component
public class DefaultRelatedItems implements RelatedItemsProvider {
  private static final Map<String,Set<String>> PAIRS=Map.of(
    "audio",Set.of("power","travel"),"power",Set.of("audio"),"coffee",Set.of("coffee"),
    "running",Set.of("running"),"desk",Set.of("desk","lighting"));
  private final ProductRepository repo; private final SearchService search;
  DefaultRelatedItems(ProductRepository r,SearchService s){repo=r;search=s;}

  public List<Related> related(Product p,String type){
    boolean comp=type.equals("COMPLEMENT");
    var wanted=new HashSet<String>();
    for(var t:p.tags.split(",")) if(comp) wanted.addAll(PAIRS.getOrDefault(t,Set.of())); else wanted.add(t);
    return repo.findAll().stream().filter(o->!o.id.equals(p.id)&&o.status.equals("ACTIVE"))
      .sorted(Comparator.comparingDouble((Product o)->score(p,o,wanted,comp)).reversed()).limit(4)
      .map(o->new Related(ProductDto.of(o),
        comp?(matches(o,wanted)>0?"Goes well with "+p.name:"You might also like")
            :(o.category.equals(p.category)?"Same category":"Similar item"))).toList();
  }
  private long matches(Product o,Set<String> wanted){ return Arrays.stream(o.tags.split(",")).filter(wanted::contains).count(); }
  private double score(Product p,Product o,Set<String> wanted,boolean comp){
    if(comp) return matches(o,wanted);
    var a=search.vector(p.id); var b=search.vector(o.id);
    double base=o.category.equals(p.category)?1:0;
    return a!=null&&b!=null?SearchService.cosine(a,b)+0.1*base:base+0.2*matches(o,wanted);
  }
}
