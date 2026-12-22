# ShopStream Store

## Requirements
JDK 17+, Maven 3.9+, Node 18+. Backend libraries (web, data-jpa, validation, H2) and frontend (React 18, Vite 5) install automatically.

## Backend (PowerShell, terminal 1)
    winget install Microsoft.OpenJDK.17
    winget install OpenJS.NodeJS.LTS
    # Maven: download the binary zip from maven.apache.org and add its bin folder to PATH
    cd backend
    $env:EMBEDDING_API_KEY="your-key"
    mvn spring-boot:run

## Frontend (terminal 2)
    cd frontend
    npm install
    npm run dev
Open http://localhost:5173

## Environment variables
| Name | Default |
|---|---|
| EMBEDDING_API_KEY | none (keyword fallback if unset) |
| EMBEDDING_BASE_URL | https://generativelanguage.googleapis.com/v1beta |
| EMBEDDING_MODEL | gemini-embedding-001 |
| CHAT_MODEL | gemini-3.8-flash (uses EMBEDDING_API_KEY) |

Uses the Gemini `embedContent` and `generateContent` APIs.

## API
- GET /products?category=&q=&page=&size=
- GET /products/{id}
- GET /products/{id}/related?type=SIMILAR|COMPLEMENT
- POST /search/semantic `{"query":"...","limit":10}`
- POST /assistant/chat `{"sessionId":"s1","message":"gift for a runner"}`
- POST /orders `{"customerEmail":"a@b.com","lines":[{"productId":"PRD-001","quantity":1}]}` (optional Idempotency-Key header)
- GET /orders/{id or orderNumber}?email=
- GET /orders?customerEmail=

## Test the journey
1. Search "wireless listening for commuting": expect Earbuds in the top 3, no fallback badge.
2. Try "gift for someone who runs" (shorts/hoodie) and "morning coffee ritual" (pour-over).
3. Open Earbuds: the charger appears under "Goes well with this". Click it and add it.
4. Place the order and note the order number.
5. My orders: look up by number + email, then leave the number blank for history.
6. Order 4 Coffee Mugs (stock 3): expect a 409 message and unchanged stock.
7. Restart without the API key: the fallback badge appears.

H2 is in memory, so orders reset on restart.