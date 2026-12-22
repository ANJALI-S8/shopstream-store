package com.shop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.shop.Dtos.*;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import org.slf4j.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Shopping assistant. Tools call the same services as the REST API.
 * The model can only PREPARE an order. An order is placed by plain Java code,
 * and only when the shopper's next message is an explicit yes.
 */
@Service
public class ChatService {
  public record PendingLine(String productId, String name, int quantity, BigDecimal unitPrice) {}
  public record PendingOrder(String customerEmail, List<PendingLine> lines, BigDecimal subtotal) {}
  public record Reply(String reply, List<String> toolCalls, List<ProductDto> suggestedProducts,
                      PendingOrder pendingOrder, OrderDto order) {}

  private static final Logger log = LoggerFactory.getLogger(ChatService.class);
  private static final Pattern YES = Pattern.compile("^\\s*(yes|confirm|yes[, ]+(please|confirm|place it|place the order)|place it|place the order)[\\s.!]*$", Pattern.CASE_INSENSITIVE);
  private static final Pattern NO = Pattern.compile("^\\s*(no|cancel|stop|no thanks)[\\s.!]*$", Pattern.CASE_INSENSITIVE);
  private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

  private static final String SYSTEM = """
      You are the ShopStream shopping assistant. Keep replies short and plain text, no markdown.
      Only mention products, IDs, prices and stock that a tool returned. Never invent them.
      Use searchProducts to find items and getRelated for add-ons.
      To buy, ask for the shopper's email if you do not have it, then call prepareOrder.
      Never say an order has been placed. The system places it after the shopper says yes.
      """;

  private static final String TOOLS = """
      [{"functionDeclarations":[
        {"name":"searchProducts","description":"Search the catalog by meaning","parameters":{"type":"object","properties":{"query":{"type":"string"}},"required":["query"]}},
        {"name":"getProduct","description":"Get one product by ID","parameters":{"type":"object","properties":{"id":{"type":"string"}},"required":["id"]}},
        {"name":"getRelated","description":"Get related products","parameters":{"type":"object","properties":{"id":{"type":"string"},"type":{"type":"string","enum":["SIMILAR","COMPLEMENT"]}},"required":["id","type"]}},
        {"name":"prepareOrder","description":"Prepare an order for the shopper to confirm","parameters":{"type":"object","properties":{"email":{"type":"string"},"items":{"type":"array","items":{"type":"object","properties":{"productId":{"type":"string"},"quantity":{"type":"integer"}},"required":["productId","quantity"]}}},"required":["email","items"]}}
      ]}]""";

  private static class Session {
    final List<JsonNode> history = new ArrayList<>();
    PendingOrder pending;
    String key;
  }

  private final ObjectMapper json = new ObjectMapper();
  private final Map<String, Session> sessions = new ConcurrentHashMap<>();
  private final ProductService products;
  private final SearchService search;
  private final OrderService orders;
  private final RestClient http;
  private final String apiKey, model;

  ChatService(ProductService products, SearchService search, OrderService orders,
              @Value("${embedding.base-url}") String url,
              @Value("${embedding.api-key}") String apiKey,
              @Value("${CHAT_MODEL:gemini-3.8-flash}") String model) {
    this.products = products;
    this.search = search;
    this.orders = orders;
    this.apiKey = apiKey;
    this.model = model;
    var factory = new SimpleClientHttpRequestFactory();
    factory.setConnectTimeout(Duration.ofSeconds(5));
    factory.setReadTimeout(Duration.ofSeconds(30));
    this.http = RestClient.builder().baseUrl(url).requestFactory(factory).build();
  }

  public Reply chat(String sessionId, String message) {
    var session = sessions.computeIfAbsent(sessionId, k -> new Session());
    synchronized (session) {
      if (session.pending != null) {
        if (YES.matcher(message).matches()) return confirm(session);
        session.pending = null;
        if (NO.matcher(message).matches())
          return remember(session, message, "Okay, I cancelled that. Nothing was ordered.", null);
      }
      return converse(session, message);
    }
  }

  private Reply confirm(Session s) {
    var p = s.pending;
    var lines = p.lines().stream().map(l -> new LineRequest(l.productId(), l.quantity())).toList();
    s.pending = null;
    try {
      var order = orders.place(new OrderRequest(p.customerEmail(), lines), s.key);
      return remember(s, "yes", "Order placed. Your order number is " + order.orderNumber() + ".", order);
    } catch (ResponseStatusException e) {
      return remember(s, "yes", "I couldn't place the order: " + e.getReason() + ".", null);
    }
  }

  private Reply remember(Session s, String user, String answer, OrderDto order) {
    s.history.add(turn("user", user));
    s.history.add(turn("model", answer));
    return new Reply(answer, order == null ? List.of() : List.of("placeOrder"), List.of(), null, order);
  }

  private ObjectNode turn(String role, String text) {
    var node = json.createObjectNode().put("role", role);
    node.putArray("parts").addObject().put("text", text);
    return node;
  }

  private Reply converse(Session s, String message) {
    if (s.history.size() > 40) s.history.clear();
    int start = s.history.size();
    var calls = new ArrayList<String>();
    var found = new LinkedHashMap<String, ProductDto>();
    s.history.add(turn("user", message));
    try {
      if (apiKey.isBlank()) throw new IllegalStateException("EMBEDDING_API_KEY not set");
      for (int round = 0; round < 5; round++) {
        var content = ask(s.history);
        s.history.add(content); // sent back unchanged: keeps thought signatures
        var results = json.createArrayNode();
        var text = new StringBuilder();
        for (var part : content.path("parts")) {
          if (part.has("functionCall")) {
            var call = part.get("functionCall");
            var name = call.path("name").asText();
            calls.add(name);
            var response = results.addObject().putObject("functionResponse");
            response.put("name", name);
            if (call.has("id")) response.set("id", call.get("id"));
            response.set("response", run(s, name, call.path("args"), found));
          } else if (!part.path("thought").asBoolean()) {
            text.append(part.path("text").asText());
          }
        }
        if (s.pending != null) {
          // The summary comes from live data, not from the model.
          var answer = "Here is your order. Reply \"yes\" to place it, or \"no\" to cancel.";
          s.history.add(json.createObjectNode().put("role", "user").set("parts", results));
          s.history.add(turn("model", answer));
          return new Reply(answer, calls, List.of(), s.pending, null);
        }
        if (results.isEmpty()) {
          if (text.length() == 0) break;
          return new Reply(text.toString().trim(), calls, List.copyOf(found.values()), null, null);
        }
        s.history.add(json.createObjectNode().put("role", "user").set("parts", results));
      }
      throw new IllegalStateException("No final answer from model");
    } catch (Exception e) {
      log.warn("Assistant failed: {}", e.getMessage());
      s.history.subList(start, s.history.size()).clear();
      s.pending = null;
      return new Reply("The assistant is unavailable right now. Please use the search box on the Shop page.",
          calls, List.of(), null, null);
    }
  }

  private JsonNode ask(List<JsonNode> history) throws Exception {
    var body = json.createObjectNode();
    body.putObject("systemInstruction").putArray("parts").addObject().put("text", SYSTEM);
    ArrayNode contents = body.putArray("contents");
    history.forEach(contents::add);
    body.set("tools", json.readTree(TOOLS));
    var response = generate(body);
    var content = response.path("candidates").path(0).path("content");
    if (!content.has("parts")) throw new IllegalStateException("Empty model response");
    return content;
  }

  /** Busy models (429 or 503) are common, so try the main model, then a lighter backup. */
  private JsonNode generate(ObjectNode body) throws Exception {
    RestClientResponseException busy = null;
    for (var name : List.of(model, "gemini-3.5-flash-lite", model)) {
      try {
        return http.post()
            .uri("/models/" + name + ":generateContent")
            .header("x-goog-api-key", apiKey)
            .body(body)
            .retrieve()
            .body(JsonNode.class);
      } catch (RestClientResponseException e) {
        int status = e.getStatusCode().value();
        if (status != 429 && status != 503) throw e;
        log.warn("Model {} is busy ({}), retrying", name, status);
        busy = e;
        Thread.sleep(1000);
      }
    }
    throw busy;
  }

  private ObjectNode run(Session s, String name, JsonNode args, Map<String, ProductDto> found) {
    var out = json.createObjectNode();
    try {
      switch (name) {
        case "searchProducts" -> {
          var list = search.search(args.path("query").asText(), 4).results().stream().map(Hit::product).toList();
          list.forEach(p -> found.put(p.id(), p));
          out.set("products", json.valueToTree(list));
        }
        case "getProduct" -> {
          var p = products.get(args.path("id").asText());
          found.put(p.id(), p);
          out.set("product", json.valueToTree(p));
        }
        case "getRelated" -> {
          var list = products.related(args.path("id").asText(), args.path("type").asText());
          list.forEach(r -> found.put(r.product().id(), r.product()));
          out.set("related", json.valueToTree(list));
        }
        case "prepareOrder" -> prepare(s, args, out);
        default -> out.put("error", "Unknown tool");
      }
    } catch (ResponseStatusException e) {
      out.put("error", e.getReason());
    }
    return out;
  }

  private void prepare(Session s, JsonNode args, ObjectNode out) {
    var email = args.path("email").asText().trim().toLowerCase();
    if (!EMAIL.matcher(email).matches()) { out.put("error", "A valid email is required"); return; }
    var quantities = new LinkedHashMap<String, Integer>();
    for (var item : args.path("items")) {
      int q = item.path("quantity").asInt();
      if (q < 1 || q > 999) { out.put("error", "Quantity must be 1 to 999"); return; }
      quantities.merge(item.path("productId").asText(), q, Integer::sum);
    }
    if (quantities.isEmpty()) { out.put("error", "No items"); return; }
    var lines = new ArrayList<PendingLine>();
    var subtotal = BigDecimal.ZERO;
    for (var e : quantities.entrySet()) {
      var p = products.get(e.getKey());
      if (!"ACTIVE".equals(p.status()) || p.stockLevel() < e.getValue()) {
        out.put("error", "Insufficient stock for " + p.name());
        return;
      }
      lines.add(new PendingLine(p.id(), p.name(), e.getValue(), p.price()));
      subtotal = subtotal.add(p.price().multiply(BigDecimal.valueOf(e.getValue())));
    }
    s.pending = new PendingOrder(email, lines, subtotal);
    s.key = UUID.randomUUID().toString();
    out.put("status", "awaiting shopper confirmation");
  }
}