package com.shop;
import java.util.List;
public interface RelatedItemsProvider { List<Dtos.Related> related(Product p,String type); }
