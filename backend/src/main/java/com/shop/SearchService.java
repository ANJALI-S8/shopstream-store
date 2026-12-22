// package com.shop;
// import com.shop.Dtos.*;
// import java.util.*;
// import java.util.concurrent.ConcurrentHashMap;
// import org.slf4j.*;
// import org.springframework.boot.context.event.ApplicationReadyEvent;
// import org.springframework.context.event.EventListener;
// import org.springframework.stereotype.Service;
// @Service
// public class SearchService {
//   private static final Logger log=LoggerFactory.getLogger(SearchService.class);
//   private static final Set<String> STOP=Set.of("for","the","who","and","with","something","someone","my");
//   private final ProductRepository repo; private final EmbeddingProvider provider;
//   private final Map<String,float[]> index=new ConcurrentHashMap<>();
//   SearchService(ProductRepository r,EmbeddingProvider p){repo=r;provider=p;}

//   @EventListener(ApplicationReadyEvent.class)
//   public void onStart(){ try{ reindex(); }catch(Exception e){ log.warn("Indexing failed, keyword fallback active: {}",e.getMessage()); } }

//   public synchronized void reindex(){
//     var all=repo.findAll();
//     var vectors=provider.embed(all.stream().map(Product::text).toList());
//     for(int i=0;i<all.size();i++) index.put(all.get(i).id,vectors.get(i));
//   }
//   public float[] vector(String id){ return index.get(id); }

//   static double cosine(float[] a,float[] b){
//     double dot=0,x=0,y=0;
//     for(int i=0;i<a.length;i++){ dot+=a[i]*b[i]; x+=a[i]*a[i]; y+=b[i]*b[i]; }
//     return x==0||y==0?0:dot/Math.sqrt(x*y);
//   }
//   private double keyword(Product p,String query){
//     var words=Arrays.stream(query.toLowerCase().split("\\W+")).filter(w->w.length()>2&&!STOP.contains(w)).toList();
//     var text=p.text().toLowerCase();
//     return words.isEmpty()?0:(double)words.stream().filter(text::contains).count()/words.size();
//   }
//   public SearchResponse search(String query,int limit){
//     float[] q=null;
//     try{ if(index.isEmpty()) reindex(); q=provider.embed(List.of(query)).get(0); }
//     catch(Exception e){ log.warn("Embedding failed: {}",e.getMessage()); }
//     final float[] qv=q;
//     var hits=repo.findAll().stream().map(p->{
//         double k=keyword(p,query);
//         double s=qv==null||index.get(p.id)==null?k:0.85*cosine(qv,index.get(p.id))+0.15*k;
//         return new Hit(p.id,p.name,s,ProductDto.of(p));
//       }).filter(h->h.score()>0).sorted(Comparator.comparingDouble(Hit::score).reversed()).limit(limit).toList();
//     return new SearchResponse(query,qv==null?"KEYWORD_FALLBACK":"SEMANTIC",hits);
//   }
// }
package com.shop;
import com.shop.Dtos.*;
import java.math.BigDecimal;
import java.util.*;
import java.util.regex.Pattern;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.*;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
@Service
public class SearchService {
  private static final Logger log=LoggerFactory.getLogger(SearchService.class);
  private static final Set<String> STOP=Set.of("for","the","who","and","with","something","someone","my");
  private static final Pattern MAX_PRICE=Pattern.compile("\\b(?:under|below|less than|max)\\s*\\$?\\s*(\\d+(?:\\.\\d+)?)(?:\\s*dollars?)?",Pattern.CASE_INSENSITIVE);
  private final ProductRepository repo; private final EmbeddingProvider provider;
  private final Map<String,float[]> index=new ConcurrentHashMap<>();
  SearchService(ProductRepository r,EmbeddingProvider p){repo=r;provider=p;}

  @EventListener(ApplicationReadyEvent.class)
  public void onStart(){ try{ reindex(); }catch(Exception e){ log.warn("Indexing failed, keyword fallback active: {}",e.getMessage()); } }

  public synchronized void reindex(){
    var all=repo.findAll();
    var vectors=provider.embed(all.stream().map(Product::text).toList());
    for(int i=0;i<all.size();i++) index.put(all.get(i).id,vectors.get(i));
  }
  public float[] vector(String id){ return index.get(id); }

  static double cosine(float[] a,float[] b){
    double dot=0,x=0,y=0;
    for(int i=0;i<a.length;i++){ dot+=a[i]*b[i]; x+=a[i]*a[i]; y+=b[i]*b[i]; }
    return x==0||y==0?0:dot/Math.sqrt(x*y);
  }
  private double keyword(Product p,String query){
    var words=Arrays.stream(query.toLowerCase().split("\\W+")).filter(w->w.length()>2&&!STOP.contains(w)).toList();
    var text=p.text().toLowerCase();
    return words.isEmpty()?0:(double)words.stream().filter(text::contains).count()/words.size();
  }
  public SearchResponse search(String query,int limit){
    var price=MAX_PRICE.matcher(query);
    final BigDecimal max=price.find()?new BigDecimal(price.group(1)):null;
    final String rest=max==null?query:price.replaceAll("").trim();
    final boolean priceOnly=rest.isBlank();
    final String text=priceOnly?query:rest;
    float[] q=null;
    try{ if(index.isEmpty()) reindex(); q=provider.embed(List.of(text)).get(0); }
    catch(Exception e){ log.warn("Embedding failed: {}",e.getMessage()); }
    final float[] qv=q;
    var hits=repo.findAll().stream().filter(p->max==null||p.price.compareTo(max)<=0).map(p->{
        double k=keyword(p,text);
        double s=qv==null||index.get(p.id)==null?k:0.85*cosine(qv,index.get(p.id))+0.15*k;
        return new Hit(p.id,p.name,s,ProductDto.of(p));
      }).filter(h->priceOnly||h.score()>0).sorted(Comparator.comparingDouble(Hit::score).reversed()).limit(limit).toList();
    // Hide weak matches: keep only results scoring close to the best one.
    if(qv!=null&&!priceOnly&&!hits.isEmpty()){
      double cutoff=hits.get(0).score()*0.92;
      hits=hits.stream().filter(h->h.score()>=cutoff).toList();
    }
    return new SearchResponse(query,qv==null?"KEYWORD_FALLBACK":"SEMANTIC",hits);
  }
}