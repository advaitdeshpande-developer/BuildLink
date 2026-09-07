# BuildLink 🚧

BuildLink is a smart construction, society management, and contractor marketplace platform that connects residents, societies, builders, suppliers, contractors, and service providers through real-time, location-based allocation.

---

## 🏗️ Production Architecture Diagram

```mermaid
graph TD
    subgraph Client Tier [Client Tier - React & Tailwind]
        UserAgent["Web Browser (Client)"]
        SocketClient["Socket.io Client"]
        MapTelemetry["Leaflet / Canvas GPS Tracker"]
    end

    subgraph Proxy & Gateway [Ingress & Reverse Proxy]
        Nginx["Nginx Reverse Proxy (Port 3000)"]
    end

    subgraph Application Tier [Application Tier - Node & Express]
        APIExpress["Express REST Server (Port 5000)"]
        SocketServer["Socket.io WebSocket Server"]
        AllocEngine["Intelligent Allocation Engine"]
        AIPredict["AI Forecast & Analytics Engine"]
    end

    subgraph Third Party Services [Integration Tier]
        Razorpay["Razorpay Wallet Recharge SDK"]
    end

    subgraph Database Tier [Database Tier]
        Mongoose["Mongoose Schema Layer"]
        MongoDB["MongoDB Primary Cluster"]
        JSONFallback["JSON Local database fallback"]
    end

    UserAgent -->|HTTP / REST| Nginx
    SocketClient -->|WebSocket| Nginx
    Nginx -->|Route API Requests| APIExpress
    Nginx -->|Route WS Connections| SocketServer

    APIExpress --> AllocEngine
    APIExpress --> AIPredict
    APIExpress --> Mongoose
    SocketServer --> AllocEngine
    AllocEngine --> Mongoose
    
    APIExpress -->|Simulate Payments| Razorpay

    Mongoose -->|Live Connection| MongoDB
    Mongoose -->|Offline Fallback| JSONFallback
```

---

## 📊 Database ER Diagram

The platform utilizes 16 collections to store identity, society logistics, billing, construction projects, and live coordinate telemetry:

```mermaid
erDiagram
    ROLE {
        string id PK
        string name
        string description
    }
    USER {
        string id PK
        string name
        string email
        string password
        string role
        string phoneNumber
        float walletBalance
        boolean isApproved
    }
    SOCIETY {
        string id PK
        string name
        string address
        string city
        float lat
        float lng
        int totalFlats
        string[] amenities
    }
    RESIDENT {
        string id PK
        string userId FK
        string societyId FK
        string flatNumber
        string ownershipStatus
        string status
    }
    SUPPLIER {
        string id PK
        string userId FK
        string[] categories
        float serviceRadius
        float basePrice
        float rating
        float completionRate
        int responseTime
        float lat
        float lng
        string availabilityStatus
    }
    PRODUCT {
        string id PK
        string supplierId FK
        string name
        string category
        string description
        float price
        int stockQuantity
        string unit
    }
    SERVICE {
        string id PK
        string name
        string category
        string description
        float price
    }
    PROJECT {
        string id PK
        string ownerId FK
        string name
        string description
        float budget
        string status
        date startDate
        date endDate
        int workforceCount
    }
    BOOKING {
        string id PK
        string residentId FK
        string supplierId FK
        string category
        string status
        float lat
        float lng
        string description
        float price
        string paymentStatus
        float rating
        string review
    }
    PAYMENT {
        string id PK
        string bookingId FK
        string userId FK
        float amount
        string paymentMethod
        string transactionType
        string status
        string gstInvoiceNumber
    }
    COMPLAINT {
        string id PK
        string userId FK
        string societyId FK
        string title
        string description
        string status
    }
    REVIEW {
        string id PK
        string bookingId FK
        string reviewerId FK
        string targetId FK
        float rating
        string comment
    }
    NOTIFICATION {
        string id PK
        string userId FK
        string title
        string message
        string type
        boolean read
    }
    VISITOR_LOG {
        string id PK
        string societyId FK
        string visitorName
        string purpose
        string flatNumber
        date entryTime
        date exitTime
        string status
    }
    SUPPLIER_LOCATION {
        string supplierId PK
        float lat
        float lng
    }
    CHAT_MESSAGE {
        string id PK
        string bookingId FK
        string senderId FK
        string message
        date timestamp
    }

    USER ||--o| RESIDENT : "has profile"
    USER ||--o| SUPPLIER : "has profile"
    SOCIETY ||--o{ RESIDENT : "contains"
    SOCIETY ||--o{ VISITOR_LOG : "monitors"
    SUPPLIER ||--o{ PRODUCT : "catalogs"
    USER ||--o{ PROJECT : "owns"
    USER ||--o{ BOOKING : "requests"
    SUPPLIER ||--o{ BOOKING : "accepts"
    BOOKING ||--o| PAYMENT : "generates"
    USER ||--o{ COMPLAINT : "files"
    BOOKING ||--o| REVIEW : "receives"
    USER ||--o{ NOTIFICATION : "receives"
    SUPPLIER ||--o| SUPPLIER_LOCATION : "telemetry"
    BOOKING ||--o{ CHAT_MESSAGE : "contains"
```

---

## 🔌 API Endpoints Summary

All APIs are prefixed with `/api` and utilize JWT Authentication headers (`Authorization: Bearer <token>`).

### 1. Authentication & Security
- `POST /api/auth/register` - Create user profile. Automatically initializes base details (Resident, Supplier).
- `POST /api/auth/login` - Verify password and return JWT authorization token.
- `GET /api/auth/me` - Fetch details of active logged in user profile.

### 2. Society Admin & Operations
- `GET /api/societies` - List all registered society listings.
- `POST /api/resident/join-society` - Link resident profile to a flat (Pending Admin approval).
- `GET /api/society-admin/residents` - Lists pending resident links in their society.
- `POST /api/society-admin/approve-resident/:residentId` - Approves flat linkage, permitting logins.
- `POST /api/society/notices` - Broadcast notice circular (Notifies all residents).
- `POST /api/society/visitor-logs` - Request gate clearance entry.
- `POST /api/society/visitor-logs/:id/status` - Approve/Deny visitor entry.
- `POST /api/society/complaints` - Raise maintenance ticket.
- `POST /api/society/complaints/:id/status` - Change complaint status (In-progress, Resolved).

### 3. Marketplace & Suppliers
- `GET /api/marketplace/suppliers` - Search suppliers by coordinates and category.
- `PUT /api/marketplace/supplier-profile` - Update radius, categories, and online status.
- `GET /api/marketplace/products` - Browse catalog items.
- `POST /api/marketplace/products` - Catalog raw hardware materials (Supplier only).
- `POST /api/marketplace/quotations` - Submit quotation for bulk orders.

### 4. Bookings & Real-Time Dispatches
- `POST /api/bookings` - Submit service request (Triggers Haversine calculation, prioritizes contractors, and initializes real-time Socket expansion).
- `GET /api/bookings` - Retrieve booking history.
- `POST /api/bookings/:id/status` - Advance booking status.
- `POST /api/bookings/:id/review` - Review and rate supplier.

### 5. AI Analytics & Forecasts
- `GET /api/ai/recommendations` - Predict best vendor matching location and cost-efficiency.
- `GET /api/ai/forecast` - Load demand forecast for materials.
- `GET /api/ai/analytics` - Revenue and satisfaction stats.

---

## 🚀 Deployment Guide

### Local Development (Direct)
1. **Requirements**: Node.js v18+, NPM v10+.
2. **Backend Setup**:
   ```bash
   cd backend
   npm install
   # Create a .env file with process parameters (optional, defaults provided)
   npm start
   ```
3. **Frontend Setup**:
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:3000` in browser.

### Multi-Container Docker Deployment (Staging / Production)
1. **Requirements**: Docker & Docker Compose installed.
2. Build and launch all services:
   ```bash
   docker-compose up --build
   ```
   This will boot:
   - **MongoDB** cluster on port `27017`
   - **API Server** on port `5000`
   - **Nginx Web Server & SPA Client** on port `3000`

---

## 🧪 Testing Strategy

The platform maintains a robust verification roadmap:

### 1. Unit Testing
- **Haversine Distance**: Verify accuracy against geographical benchmarks.
- **Priority Scoring**: Confirm suppliers are correctly ordered under varying combinations of distance, response speed, and customer ratings.

### 2. Integration Testing
- **JWT Authorization**: Enforce RBAC barriers (e.g. ensure Resident accounts cannot execute vendor approvals).
- **Offline DB Resilience**: Shut down MongoDB and verify the Node system gracefully falls back to reading/writing `db_fallback.json` without interruptions.

### 3. End-to-End Visual Verification
1. Log in to `http://localhost:3000` as Resident using `resident@buildlink.com` / `resident123`.
2. Open a second split-browser tab and login as Supplier `supplier@buildlink.com` / `supplier123`. Ensure status is set to **🟢 Online**.
3. In the Resident tab, request a **Cement** delivery. Notice the expanding radar graphic and status "Searching radius 5km...".
4. Within 15 seconds, the Supplier tab will receive a pop-up job offer alert with accept/reject buttons.
5. Click **Accept** on the Supplier tab.
6. The Resident tab immediately updates: "Supplier allocated! Assigned to Vikas Gupta".
7. Click **Lock in Escrow** on the Resident tab. Money is locked.
8. Click **Start Journey** on the Supplier tab. Watch the delivery truck move coordinates in real-time on both dashboards.
9. Click **Confirm Completion** on the Resident tab. The escrow funds release to the Supplier's wallet balance automatically.
