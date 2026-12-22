# Architecture decisions
## 1. Embedding storage
Options: DB column, vector DB, in-memory map. Decision: in-memory map built at startup. Tradeoff: simple for a small catalog; re-embeds on restart and does not scale across instances.
## 2. Search and fallback
Options: vector only, keyword only, hybrid. Decision: 0.85 cosine + 0.15 keyword coverage; keyword only on provider failure, flagged KEYWORD_FALLBACK. Tradeoff: weights are hand-picked.
## 3. Related items
Options: vectors, rules, LLM. Decision: SIMILAR uses cosine plus a category boost; COMPLEMENT uses tag pairing rules, behind RelatedItemsProvider. Tradeoff: rules are predictable but maintained by hand.
## 4. Order transaction
Options: optimistic locking, row locks, conditional update. Decision: one @Transactional method with `stock >= n` conditional updates; any failure rolls back. Lines snapshot name and price. Idempotency-Key is unique per order.
## 5. Exclusions
No auth (email is not proof of identity), payments, server-side cart, or chat assistant.
