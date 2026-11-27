# ShopStack — Enterprise Multi-Vendor E-Commerce Platform

[![Java](https://img.shields.io/badge/Java-17%2B-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.x-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18%20%2B%20Vite-61DAFB.svg)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Tests-50%2F50%20Passing-success.svg)](https://junit.org/junit5/)

> **Enterprise Multi-Vendor E-Commerce and Marketplace Operations Management Platform** developed for the Infosys SpringBoard Internship Program (Team 1).

---

## Architecture & Technology Stack

```
┌────────────────────────────────────────────────────────┐
│              Client Application (React + Vite)         │
│   Customer Storefront • Vendor Portal • Admin Panel    │
└───────────────────────────┬────────────────────────────┘
                            │ REST / JSON (JWT + Firebase Auth)
┌───────────────────────────▼────────────────────────────┐
│              Spring Boot Application Server            │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ User & Security       │  │ Catalog & Vendor       │ │
│  └───────────────────────┘  └────────────────────────┘ │
│  ┌───────────────────────┐  ┌────────────────────────┐ │
│  │ Cart, Wishlist & Coup.│  │ Orders & Payments      │ │
│  └───────────────────────┘  └────────────────────────┘ │
└───────────────────────────┬────────────────────────────┘
                            │ JPA / Hibernate
┌───────────────────────────▼────────────────────────────┐
│           PostgreSQL Relational Database               │
└────────────────────────────────────────────────────────┘
```

### Core Technologies
- **Backend:** Java 17+, Spring Boot 3, Spring WebMVC, Spring Data JPA, Spring Security, Hibernate ORM
- **Security:** Stateless JWT Authentication (`jjwt 0.12.6`), Firebase ID Token Verification, Role-Based Access Control (`ROLE_ADMIN`, `ROLE_VENDOR`, `ROLE_CUSTOMER`), BCrypt hashing, IDOR tenant protection
- **Frontend:** React, Vite, React Router, Firebase Auth
- **Database:** PostgreSQL 16+ with relational integrity constraints and JPA Criteria specifications
- **Containerization:** Docker multi-stage builds & Docker Compose
- **Testing:** JUnit 5, Mockito, Spring Boot Test

---

## Quick Start Guide

### 1. Configure Environment Variables
Never commit `.env` files or credentials. Copy the example templates and fill in your local values:

```bash
# Backend & Docker environment
cp .env.example .env

# Frontend Firebase configuration (if using Google sign-in)
cp frontend/.env.example frontend/.env
```

All required variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET`, `FIREBASE_PROJECT_ID`) and optional bootstrap/payment settings are documented inside `.env.example` and `frontend/.env.example`.

---

### Option 1: Docker Compose (Backend + PostgreSQL)

```bash
git clone https://github.com/Minakshi-waghmare/Infosys-SpringBoot.git
cd Infosys-SpringBoot

# Ensure .env is configured from .env.example first
docker compose up --build
```

- **Backend API:** `http://localhost:8080`
- **PostgreSQL:** `localhost:5432` (uses credentials from `.env`)

---

### Option 2: Local Native Execution

**Prerequisites:** Java 17+, Maven 3.9+, Node.js 18+, PostgreSQL 16+ running locally.

1. **Backend:**
   ```bash
   cd ecommerce
   ./mvnw test
   ./mvnw spring-boot:run
   ```
2. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   - **Frontend URL:** `http://localhost:5173`
   - **Backend URL:** `http://localhost:8080`

---

## Marketplace Workflow

1. **Vendor Onboarding:** Register via **Create account -> Apply as a vendor**. Applications start as `PENDING` and require approval in **Admin -> Vendors**.
2. **Catalog & Approval:** Approved vendors submit products from **Vendor -> Products**. New submissions remain `PENDING` until approved in **Admin -> Products**.
3. **Storefront & Checkout:** Approved, in-stock products appear in the customer catalog, support coupons and cart persistence, and complete through the sandbox payment checkout flow.
4. **Dashboards & Orders:** Completed orders update **Customer -> My Orders**, **Vendor -> Orders / Analytics**, and **Admin -> Dashboard / Orders**.

---

## Automated Test Verification

Backend suite (`ecommerce/`):

```text
Tests run: 50, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

- `BrandControllerTest`: 4/4 passed
- `CouponServiceTest`: 5/5 passed
- `OrderPaymentServiceTest`: 13/13 passed
- `ProductServiceTest`: 22/22 passed
- `VendorServiceTest`: 5/5 passed
- `EcommerceApplicationTests`: 1/1 passed (context load)
