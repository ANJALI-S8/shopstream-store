# Architecture decisions

## 1. Embedding storage
**Context:** Product text must be indexed for meaning-based search.
**Options:** Database column, vector database, in-memory map.
**Decision:** In-memory map built at startup from name, descriptions and tags.
**Tradeoffs:** Simple for a small catalog. Re-embeds on every restart and does not scale across instances. Changing the embedding model requires a full reindex.

## 2. Search, ranking and fallback
**Context:** Shoppers search by intent, and the embedding provider can fail.
**Options:** Vector only, keyword only, hybrid.
**Decision:** 0.85 cosine + 0.15 keyword coverage. A price phrase such as "under $40" is a hard filter applied before ranking. If embedding fails, use keyword score and return `KEYWORD_FALLBACK`.
**Tradeoffs:** Weights are hand-picked. There is no relevance cutoff, so lower-ranked results can be unrelated.

## 3. Related items
**Context:** "Similar" and "goes well with" are different needs.
**Options:** Vectors, rules, LLM.
**Decision:** SIMILAR uses cosine similarity plus a category boost. COMPLEMENT uses tag pairing rules. Both sit behind `RelatedItemsProvider`.
**Tradeoffs:** Rules are predictable and cheap but maintained by hand.

## 4. Order transaction
**Context:** Stock must never go negative.
**Options:** Optimistic locking, row locks, conditional update.
**Decision:** One `@Transactional` method with `stock >= quantity` conditional updates. Any failure rolls back. Lines snapshot name and price. The idempotency key is unique per order.
**Tradeoffs:** Simple and safe, but there is no stock reservation during checkout.

## 5. Shopping assistant
**Context:** Chat must use the real catalog and never order by mistake.
**Options:** Keyword bot, LLM that orders directly, LLM with a code-enforced confirmation.
**Decision:** Gemini function calling with four tools (`searchProducts`, `getProduct`, `getRelated`, `prepareOrder`) that call the same services as the REST API. Java places the order only after an explicit "yes". A busy model is retried with a lighter backup.
**Tradeoffs:** Confirmation phrases are a fixed list. Sessions are in memory. The LLM adds latency and depends on an external service.

## 6. Voice search
**Context:** Offer a hands-free way to search.
**Options:** Server-side speech-to-text, browser Web Speech API.
**Decision:** Browser API; the text goes through the normal search.
**Tradeoffs:** No extra backend or key, but browser support varies and it needs internet.

## 7. Deliberate exclusions
Authentication, payments, emails, server-side cart and image search. Order and search services are separate so these can be added later.

## 8. Frontend framework and browsing
**Context:** The brief allows React 18 or Angular 17 for the storefront.
**Options:** React 18 with Vite, Angular 17. For filtering: server queries or in-browser filtering.
**Decision:** React 18 with Vite, using component state and no router or state library. Filters, sorting and paging run in the browser on the loaded products.
**Tradeoffs:** Quick and responsive for a 20-product catalog. A large catalog would need server-side filtering and paging. Pages have no shareable URLs, and the cart is lost on refresh.