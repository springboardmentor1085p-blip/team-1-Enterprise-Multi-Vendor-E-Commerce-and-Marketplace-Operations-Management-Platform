# ShopStack — Enterprise Multi-Vendor E-Commerce Platform

[![Java](https://img.shields.io/badge/Java-17%2B-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.x-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Tests-50%2F50%20Passing-success.svg)](https://junit.org/junit5/)
[![License](https://img.shields.io/badge/License-Academic-lightgrey.svg)]()

> **Enterprise Multi-Vendor E-Commerce and Marketplace Operations Management Platform** developed for the Infosys SpringBoard Internship Program (Team 1).

---

## 🏛 Architecture & Technology Stack

ShopStack is designed as a modular enterprise multi-vendor commerce platform with clean separation between client layers, business domains, and persistent storage:

```
┌────────────────────────────────────────────────────────┐
│              Client Applications / Frontends           │
│       React.js Customer Storefront & Vendor Portal     │
│                Admin Operations Dashboard              │
└───────────────────────────┬────────────────────────────┘
                            │ REST / JSON (JWT + Firebase Auth)
┌───────────────────────────▼────────────────────────────┐
│              Spring Boot Application Server            │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ User & Security (M1/2)│  │ Catalog & Vendor (M3)  │ │
│  └───────────────────────┘  └────────────────────────┘ │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ Cart & Checkout (M4)  │  │ Orders & Payments (M5) │ │
│  └───────────────────────┘  └────────────────────────┘ │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ Inventory & Ship (M6) │  │ Pricing & Reviews (M7) │ │
│  └───────────────────────┘  └────────────────────────┘ │
└───────────────────────────┬────────────────────────────┘
                            │ JPA / Hibernate
┌───────────────────────────▼────────────────────────────┐
│           PostgreSQL Relational Database (16)          │
└────────────────────────────────────────────────────────┘
```

### Core Technologies
* **Backend:** Java 17+, Spring Boot 3, Spring WebMVC, Spring Data JPA, Spring Security, Hibernate ORM
* **Security:** Stateless JWT Authentication (`jjwt 0.12.6`), Firebase ID Token Verification, Role-Based Access Control (`ROLE_ADMIN`, `ROLE_VENDOR`, `ROLE_CUSTOMER`), BCrypt hashing, IDOR tenant protection
* **Frontend:** React.js (Vite), React Router, Context API
* **Database:** PostgreSQL 16/18 with relational integrity constraints and dynamic JPA Criteria specifications
* **Containerization:** Docker multi-stage builds & Docker Compose
* **Testing:** JUnit 5, Mockito, Spring Boot Test, Postman

---

## 👥 Module Ownership & Responsibilities

| Member | Domain Ownership | Responsibilities & Status |
| :---: | :--- | :--- |
| **M1** | Architecture & Lead | Repository structure, CI/CD, standards coordination |
| **M2** | Authentication & Users | User registration, JWT issuance, OAuth2/Firebase login, profile management |
| **M3** | **Product Catalog & Vendor Management** | **100% Complete** (CRUD, Variants, Categories, Brands, Commission Engine, Settlement Statements, Vendor Analytics, Rating Sorting, Dockerization) |
| **M4** | Cart, Wishlist & Checkout | Cart CRUD, address management, price/stock checkout validation |
| **M5** | Orders, Payments & Refunds | Order lifecycle, Razorpay/sandbox payment verification, cancellations, returns & refunds |
| **M6** | Inventory & Warehouse | Stock tracking, warehouse allocation, stock movements, low-stock alerts |
| **M7** | Pricing & Reviews | Dynamic pricing & price history, coupon engine, product ratings & reviews |
| **M8** | React Frontend | Storefront, Admin/Vendor dashboards, component hierarchy |
| **M9** | Analytics & Notifications | Platform order reporting, vendor analytics, operational dashboards |

---

## 🧩 Backend Architecture & Implemented Modules

The Spring Boot backend (`ecommerce/src/main/java/com/karthi/ecommerce/`) follows a layered **Controller → Service → Repository → Model** architecture with centralized exception handling (`GlobalExceptionHandler`) and OpenAPI/Swagger documentation (`OpenApiConfig`):

1. **Authentication & Security (`Auth/`, `Controller/UserController.java`)**
   * `AuthController`, `AuthServiceImpl`, `JwtService`, `JwtAuthenticationFilter`, `SecurityConfig`
   * `FirebaseIdentityVerifier` for Google/Firebase ID token verification
   * `DataInitializer` for optional, environment-driven account bootstrapping (no hardcoded credentials)
   * `UserController` & `UserService` for user profiles and admin user management
2. **Product Catalog & Vendor Management (`Controller/ProductController.java`, `CategoryController.java`, `BrandController.java`, `VendorController.java`)**
   * **Catalog:** Product CRUD, variants (`ProductVariant`), images (`ProductImage`), category hierarchy, brand management, approval workflow (`PENDING` → `APPROVED` / `REJECTED`), and rating-based sorting.
   * **Vendors:** Vendor onboarding & approval (`VendorApproval`), commission configuration, settlement statements, top-product metrics, low-stock alerts, and vendor analytics (`VendorAnalyticsOverviewDto`).
3. **Cart & Address Management (`Controller/CartController.java`, `AddressController.java`)**
   * Persistent server-side cart (`Cart`, `CartItem`) with variant and stock validation, plus customer delivery address CRUD (`Address`).
4. **Orders, Payments, Returns & Refunds (`Controller/OrderController.java`, `PaymentController.java`, `ReturnController.java`, `RefundController.java`)**
   * Full order lifecycle (`PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `RETURNED`, `REFUNDED`) with `OrderStatusHistory` audit trail.
   * `PaymentService` & `RazorpayConfig` supporting sandbox and Razorpay payment verification, plus `ReturnService` and `RefundService`.
5. **Inventory & Warehouse (`Controller/InventoryController.java`)**
   * `Inventory`, `Warehouse`, and `StockMovement` tracking for stock updates, warehouse allocation, and movement history.
6. **Pricing, Coupons & Reviews (`Controller/PricingController.java`, `CouponController.java`, `ReviewController.java`)**
   * `PricingService` (`ProductPrice`, `PriceHistory`), `CouponService` (`Coupon`, `CouponUsage` validation and discount calculation), and `ReviewService` (`ProductReview` submissions and ratings).

---

## 🚀 Quick Start Guide

### 1. Environment Configuration
Copy the example templates and populate your local values before starting (`.env` files are gitignored and must never be committed):

```bash
# Backend & Docker environment
cp .env.example .env

# Frontend Firebase configuration (for Google sign-in)
cp frontend/.env.example frontend/.env
```

All required variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET`, `FIREBASE_PROJECT_ID`) and optional seed/payment settings are documented inside `.env.example` and `frontend/.env.example`.

---

### Option 1: Docker Compose (Backend + PostgreSQL)

```bash
# Clone the repository
git clone https://github.com/Minakshi-waghmare/Infosys-SpringBoot.git
cd Infosys-SpringBoot

# Ensure .env is configured from .env.example, then start containers
docker compose up --build
```
* **Backend URL:** `http://localhost:8080`
* **PostgreSQL:** `localhost:5432` (configured via `.env`)

---

### Option 2: Local Native Execution
**Prerequisites:** Java 17+, Maven 3.9+, Node.js 18+, PostgreSQL 16+ running locally.

1. **Run Backend Tests & Start Server:**
   ```bash
   cd ecommerce
   ./mvnw test
   ./mvnw spring-boot:run
   ```
2. **Start Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   * **Frontend URL:** `http://localhost:5173`
   * **Backend URL:** `http://localhost:8080`

---

## 🧪 Automated Test Verification

```text
Results:
Tests run: 50, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```
* **`BrandControllerTest`:** 4/4 unit tests passed.
* **`CouponServiceTest`:** 5/5 unit tests passed.
* **`OrderPaymentServiceTest`:** 13/13 unit tests passed.
* **`ProductServiceTest`:** 22/22 unit tests passed.
* **`VendorServiceTest`:** 5/5 unit tests passed.
* **`EcommerceApplicationTests`:** 1/1 context load passed.

---

## End-to-End Marketplace Workflow

1. **Vendor Onboarding:** Register via **Create account → Apply as a vendor**. The application starts as `PENDING` and is approved by an admin in **Admin → Vendors**.
2. **Product Submission & Approval:** Approved vendors submit products from **Vendor → Products**. Submissions remain `PENDING` until approved in **Admin → Products**; only approved, in-stock products appear in the customer catalog.
3. **Cart, Coupons & Checkout:** Customers add approved products to the backend cart, apply valid coupons, enter a delivery address, and complete checkout via the sandbox payment flow.
4. **Live Dashboards:** Completed orders update **Customer → My Orders**, **Vendor → Orders / Analytics**, and **Admin → Dashboard / Orders**.
5. **Reference Catalog Import (Optional):** The reference storefront catalog in `frontend/src/data/products.js` can be seeded via `scripts/import-reference-catalog.mjs` using environment credentials.
