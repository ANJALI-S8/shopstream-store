# ShopStream Store

A semantic storefront: shoppers describe what they need, discover related items, and order through the website or an AI shopping assistant.

## What it does
- **Semantic search** by meaning, blended with keyword matching. Results are ranked best first.
- **Keyword fallback** with an on-screen notice if embeddings are unavailable.
- **Price limit** in plain words: "gift under $40" (under, below, less than, max).
- **Voice search** using the browser's speech recognition (Chrome or Edge).
- **Catalog** of 20 products in Electronics, Apparel and Home.
- **Browsing**: category, price and in-stock filters, sorting, grid or list view, and pages of 8 products.
- **Quick add**: add to cart from a product card, with a confirmation message.
- **Related items**: similar products and complements.
- **Orders**: atomic stock update, price snapshot, duplicate-submit protection, history and lookup. The cart shows a subtotal.
- **Shopping assistant**: searches and prepares orders. It places one only after you confirm.

## Architecture
```mermaid
flowchart TD
  UI[React UI] -->|REST / JSON| API[Spring Boot controllers]
  API --> P[ProductService]
  API --> S[SearchService]
  API --> O[OrderService]
  API --> C[ChatService]
  C --> P
  C --> S
  C --> O
  C -->|function calling| G[Gemini API]
  S -->|embeddings| G
  S --> M[(In-memory vectors)]
  P --> DB[(H2 database)]
  S --> DB
  O --> DB
```

### Search flow
```mermaid
flowchart LR
  Q[Query] --> F[Apply price limit] --> E{Embedding works?}
  E -->|yes| H[0.85 cosine + 0.15 keyword] --> T[Top results by score]
  E -->|no| K[Keyword score only] --> R[Results with fallback notice]
```

### Assistant order flow
```mermaid
sequenceDiagram
  actor U as Shopper
  participant A as ChatService
  participant G as Gemini
  participant O as OrderService
  U->>A: Buy this, my email is a@b.com
  A->>G: Conversation and tools
  G-->>A: prepareOrder
  A-->>U: Order summary (nothing ordered yet)
  U->>A: yes
  A->>O: place order with idempotency key
  O-->>U: Order number
```

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5 |
| Backend | Java 17+, Spring Boot 3.5, Spring Data JPA, Validation |
| Database | H2 (in-memory) |
| AI | Gemini `gemini-embedding-001` for search, Gemini Flash for the assistant |

## Run it
Needs JDK 17+, Maven 3.9+ and Node 18+.

Backend (PowerShell, terminal 1):

    cd backend
    $env:EMBEDDING_API_KEY="your-key"
    mvn spring-boot:run

Frontend (terminal 2):

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173

The frontend calls the API through the Vite proxy (`/api` to port 8080). CORS is also enabled for localhost origins.

## Environment variables
| Name | Default |
|---|---|
| EMBEDDING_API_KEY | none (keyword search only, assistant off) |
| EMBEDDING_BASE_URL | https://generativelanguage.googleapis.com/v1beta |
| EMBEDDING_MODEL | gemini-embedding-001 |
| CHAT_MODEL | gemini-3.8-flash (backup when busy: gemini-3.5-flash-lite) |

## API
| Method and path | Purpose |
|---|---|
| GET /products?category=&q=&page=&size= | List and keyword filter |
| GET /products/{id} | Product detail |
| GET /products/{id}/related?type=SIMILAR or COMPLEMENT | Related items |
| POST /search/semantic `{"query":"...","limit":10}` | Semantic search |
| POST /orders `{"customerEmail":"a@b.com","lines":[{"productId":"PRD-001","quantity":1}]}` | Place order (optional Idempotency-Key header) |
| GET /orders/{id or orderNumber}?email= | One order |
| GET /orders?customerEmail= | Order history |
| POST /assistant/chat `{"sessionId":"s1","message":"gift for a runner"}` | Assistant |

## Try it
1. `wireless listening for commuting`: earbuds expected in the top 3.
2. `gift for someone who runs`: running shorts or hoodie.
3. `morning coffee ritual`: pour-over set.
4. `gift under $40`.
5. Open the earbuds, add the suggested charger, place the order, then open My orders.
6. In the assistant: "I need a gift for a runner", then buy and confirm.

## Known limitations
- No login or payments; an email is not proof of identity, and no emails are sent.
- Orders, stock, embeddings and chat sessions reset when the backend restarts.
- Search weights are tuned by hand, and lower-ranked results can be unrelated.
- The price limit is in dollars only.
- Search shows the top 4 matches, and the filters apply within them.
- Complement rules cover only some tags; other products show general suggestions.
- The cart is lost on page refresh.

## Future work
PostgreSQL with pgvector, authentication, payments, personalised recommendations, image search, automated tests.

Design decisions are in [ADR.md](ADR.md).