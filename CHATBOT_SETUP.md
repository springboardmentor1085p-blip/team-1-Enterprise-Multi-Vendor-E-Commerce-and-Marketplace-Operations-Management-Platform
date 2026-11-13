# ShopStack – Customer Support Chatbot Setup

## 1. Prerequisites
- Java 17
- Maven
- Node.js and npm
- PostgreSQL
- Git

## 2. Database Setup
1. Create a local PostgreSQL database.
2. Configure database credentials in the backend configuration.
3. Add the required test products and register a customer account.

## 3. Run Backend

Open terminal in the `ecommerce` folder:

mvn clean install
mvn spring-boot:run


Backend URL: `http://localhost:8080`

Configure your local JWT environment variables before starting the backend.

## 4. Run Chatbot Frontend

Open another terminal:


cd chatbot-ui
npm install
npm run dev


Open: `http://localhost:5173`

## 5. API Configuration

File: `chatbot-ui/src/services/api.js`


const BASE_URL = "http://localhost:8080/api";


## 6. Available Features
- Product Search and Details
- Customer Login
- Track My Order
- Order History
- Cancel Order
- FAQs
- Contact Support


## 7. Important Notes
- Each developer must use their own local database and customer account.
- Order IDs and product data may differ.
- Never commit passwords, JWT tokens or database credentials.
- Do not upload the `node_modules` folder.

**Project:** ShopStack – Customer Support Chatbot