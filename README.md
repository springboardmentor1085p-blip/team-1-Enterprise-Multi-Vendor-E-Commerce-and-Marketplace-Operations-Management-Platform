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

## 📋 Pre-Seeded Default Accounts

Upon first launch, `DataInitializer` seeds baseline accounts and catalog data:

| Role | Email | Password | Pre-seeded Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@shopstack.com` | `Admin@123` | Full access (`ROLE_ADMIN`) |
| **Categories** | Electronics, Audio, Laptops, Fashion, Home | N/A | Seeded with parent-child tree |
| **Brands** | Sony, Apple, Samsung, Nike, Logitech | N/A | Seeded certified brands |

---

## 🧪 Automated Test Verification

```text
Results:
Tests run: 32, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```
* **`BrandControllerTest`:** 4/4 unit tests passed.
* **`ProductServiceTest`:** 22/22 unit tests passed.
* **`VendorServiceTest`:** 5/5 unit tests passed.
* **`EcommerceApplicationTests`:** Context load passed.
