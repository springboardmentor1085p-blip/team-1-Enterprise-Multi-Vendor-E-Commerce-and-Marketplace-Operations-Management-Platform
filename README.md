# ShopStack — Enterprise Multi-Vendor E-Commerce Platform

[![Java](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.x-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Tests-28%2F28%20Passing-success.svg)](https://junit.org/junit5/)
[![License](https://img.shields.io/badge/License-Academic-lightgrey.svg)]()

> **Enterprise Multi-Vendor E-Commerce and Marketplace Operations Management Platform** developed for the Infosys SpringBoard Internship Program (Team 1).

---

## 🏛 Architecture & Technology Stack

ShopStack is designed as a modular enterprise multi-vendor commerce platform with clean separation between client layers, business domains, and persistent storage:

```
┌────────────────────────────────────────────────────────┐
│              Client Applications / Frontends            │
│       React.js Customer Storefront & Vendor Portal     │
│                Vite Customer Support Chatbot           │
└───────────────────────────┬────────────────────────────┘
                            │ REST / JSON (JWT Auth)
┌───────────────────────────▼────────────────────────────┐
│              Spring Boot Application Server            │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ User & Security (M1/2)│  │ Catalog & Vendor (M3)  │ │
│  └───────────────────────┘  └────────────────────────┘ │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ Cart & Checkout (M4)  │  │ Orders & Payments (M5) │ │
│  └───────────────────────┘  └────────────────────────┘ │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ Inventory & Ship (M6) │  │ Analytics & DevOps (M9)│ │
│  └───────────────────────┘  └────────────────────────┘ │
└───────────────────────────┬────────────────────────────┘
                            │ JPA / Hibernate 7
┌───────────────────────────▼────────────────────────────┐
│           PostgreSQL Relational Database (16)          │
└────────────────────────────────────────────────────────┘
```

### Core Technologies
* **Backend:** Java 21 LTS, Spring Boot 3, Spring WebMVC, Spring Data JPA, Spring Security, Hibernate ORM
* **Security:** Stateless JWT Authentication (`jjwt 0.12.6`), Role-Based Access Control (`ROLE_ADMIN`, `ROLE_VENDOR`, `ROLE_CUSTOMER`), BCrypt hashing, IDOR tenant protection
* **Database:** PostgreSQL 16/18 with relational integrity constraints and dynamic JPA Criteria specifications
* **Containerization:** Docker multi-stage builds & Docker Compose
* **Testing:** JUnit 5, Mockito, Spring Boot Test, Postman (v2.1 automated collections)

---

## 👥 Module Ownership & Responsibilities

| Member | Domain Ownership | Responsibilities & Status |
| :---: | :--- | :--- |
| **M1** | Architecture & Lead | Repository structure, CI/CD, standards coordination |
| **M2** | Authentication & Users | User registration, JWT issuance, profile management |
| **M3** | **Product Catalog & Vendor Management** | **100% Complete** (CRUD, Variants, Categories, Brands, Commission Engine, Settlement Statements, Vendor Analytics, Rating Sorting, Dockerization) |
| **M4** | Cart, Wishlist & Checkout | Cart CRUD, wishlist persistence, price/stock checkout validation |
| **M5** | Orders, Payments & Refunds | Order lifecycle, payment verification, cancellations |
| **M6** | Inventory & Warehouse | Stock reservations, reorder thresholds, shipment tracking |
| **M7** | Pricing & Reviews | Discount calculations, coupon engine, product rating submissions |
| **M8** | React Frontend | Storefront, Admin/Vendor dashboards, component hierarchy |
| **M9** | Analytics & Notifications | Platform order reporting, CSV exports, email notifications |

---

## 🚀 Quick Start Guide

### Option 1: Docker Compose (Zero-Setup Launch)
To launch the complete platform including PostgreSQL and the Spring Boot backend:

```bash
# Clone the repository
git clone https://github.com/springboardmentor1085p-blip/team-1-Enterprise-Multi-Vendor-E-Commerce-and-Marketplace-Operations-Management-Platform.git
cd team-1-Enterprise-Multi-Vendor-E-Commerce-and-Marketplace-Operations-Management-Platform

# Start containers
docker compose up --build
```
* **Backend URL:** `http://localhost:8080`
* **PostgreSQL:** `localhost:5432` (DB: `Infosys-project`, User: `postgres`, Pass: `postgres`)

---

### Option 2: Local Native Execution
**Prerequisites:** Java 21, Maven 3.9+, PostgreSQL 16+ running locally.

1. **Configure Environment Variables:**
   Copy `.env.example` to `ecommerce/.env`:
   ```bash
   cp .env.example ecommerce/.env
   ```
2. **Run Tests:**
   ```bash
   cd ecommerce
   mvn test
   ```
3. **Start the Application:**
   ```bash
   mvn spring-boot:run
   ```

---

## Bootstrap Accounts

The application does not create accounts with default passwords or provide demo login sessions. To provision a single administrator and two approved vendor accounts, set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` and both `SEED_VENDOR_1_EMAIL` / `SEED_VENDOR_1_PASSWORD` and `SEED_VENDOR_2_EMAIL` / `SEED_VENDOR_2_PASSWORD` in the deployment environment before startup. Use unique email addresses and unique passwords of at least 12 characters with uppercase, lowercase, a digit, and a symbol. Leave an email and its password blank together to skip that account; the admin pair is optional. Vendor sign-ups through the application require administrator approval.

Matching legacy seeded demo accounts are disabled at startup. Never commit populated bootstrap values or put account passwords in frontend code or documentation.

For an existing local database that already contains test accounts, `ACTIVATE_ADMIN_EMAIL` and comma-separated `ACTIVATE_VENDOR_EMAILS` keep those specific accounts enabled and vendors approved across restarts without changing their stored passwords. This only activates existing users with the expected roles; it does not create accounts.

---

## 🧪 Automated Test Verification

```text
Results:
Tests run: 50, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```
* **`BrandControllerTest`:** 4/4 unit tests passed.
* **`ProductServiceTest`:** 22/22 unit tests passed.
* **`VendorServiceTest`:** 5/5 unit tests passed.
* **`EcommerceApplicationTests`:** Context load passed.

## End-to-End Marketplace Workflow

Vendor registration is available from **Create account → Apply as a vendor**. The vendor application starts as pending; an admin approves it from **Admin → Vendors** before the vendor can submit products. Product submissions remain pending until approved in **Admin → Products**. Only approved products with available stock are shown in the customer catalogue and can be added to the backend cart.

The following local development sample was exercised against the Spring Boot API with sandbox payment:

| Step | Sample value | Result |
| :--- | :--- | :--- |
| Vendor application | A newly registered vendor account | Approved as **Workflow Sample Store** |
| Product submission | **Workflow Sample Desk Lamp**, Electronics, ₹1,499, stock 25 | Admin approved; appeared in the customer catalogue |
| Customer account | A newly registered customer account | Added one item to cart and placed an order |
| Order | `ORD-B8699CC1` | Sandbox payment completed; admin order list showed the order |
| Inventory | 25 units before purchase | 24 available after purchase |

These sample accounts and records are stored in the local development database so the workflow can be reviewed in the UI. Restart the Spring Boot app after pulling changes so it loads the admin order list endpoint.

## Importing the Reference Storefront Catalog

The 52 reference products in `frontend/src/data/products.js` can be imported into the backend marketplace using `scripts/import-reference-catalog.mjs`. The script creates missing categories, splits products evenly between two approved vendors, gives each product 25 units of initial stock, approves them, and skips names already in the catalog. It reads credentials only from environment variables:

```powershell
$env:SHOPSTACK_ADMIN_EMAIL = "admin@example.com"
$env:SHOPSTACK_ADMIN_PASSWORD = "<admin password>"
$env:SHOPSTACK_VENDOR_ONE_EMAIL = "vendor-one@example.com"
$env:SHOPSTACK_VENDOR_ONE_PASSWORD = "<vendor one password>"
$env:SHOPSTACK_VENDOR_TWO_EMAIL = "vendor-two@example.com"
$env:SHOPSTACK_VENDOR_TWO_PASSWORD = "<vendor two password>"
node .\scripts\import-reference-catalog.mjs
```
