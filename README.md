# 🧁 AI-Driven Recipe and Ingredient Marketplace for Bakers

An intelligent platform that combines **baking education, AI-powered recipe assistance, video tutorials, and an ingredient marketplace** in a single ecosystem.

The platform is designed for bakers and learners who want to discover recipes, improve their baking skills, receive AI-powered assistance, and conveniently purchase the ingredients required for their recipes.

---

## 📖 About the Project

The **AI-Driven Recipe and Ingredient Marketplace for Bakers** aims to build an integrated ecosystem connecting:

* 👨‍🍳 **Bakers / Learners** who want to learn and practice baking.
* 🏪 **Stores** that provide baking ingredients and related products.
* 👨‍💼 **Staff** who manage platform operations.
* 🛡️ **Administrators** who manage the overall system.

Unlike traditional recipe platforms, the system integrates **Artificial Intelligence** into multiple stages of the baking experience.

Users can discover recipes, watch step-by-step video tutorials, receive personalized recipe recommendations, identify ingredients from images, verify their finished dishes, and purchase required ingredients directly through the marketplace.

---

## ✨ Key Features

### 🍰 Recipe Discovery

Users can explore baking recipes with detailed information such as:

* Ingredients
* Preparation instructions
* Baking steps
* Difficulty level
* Preparation and baking time
* Video tutorials

Recipes can also be recommended based on user preferences and platform activity.

---

### 🎥 Recipe Video Tutorials

The platform provides **Video-on-Demand (VOD)** tutorials for recipes.

Users can watch baking tutorials and follow the preparation process step by step.

AI can analyze tutorial videos and generate useful summaries to help users quickly understand important steps without having to review the entire video.

---

### 🤖 AI-Powered Features

Artificial Intelligence is integrated into several parts of the platform.

#### Recipe Recommendation

Recommend recipes based on user preferences, interests, and available data.

#### Ingredient Recognition

Users can upload an image of ingredients and let AI identify them.

The recognized ingredients can then be used to discover suitable recipes.

#### Dish Verification

Users can upload an image of their completed dish.

AI analyzes the image to help determine whether the result matches the expected recipe outcome.

#### Video Step Summarization

AI analyzes recipe tutorial videos and generates concise summaries of important preparation and baking steps.

#### Demand Forecasting

The system can analyze marketplace activity and historical data to forecast ingredient demand.

This helps stores better understand potential future demand and manage their inventory.

---

## 🛒 Ingredient Marketplace

The platform includes an integrated marketplace where stores can provide baking ingredients and related products.

Users can discover ingredients required by recipes and purchase them directly through the platform.

This creates a connected experience:

**Discover Recipe → Learn Recipe → Find Ingredients → Purchase Ingredients → Bake → Verify Result**

---

## 👥 User Roles

The web app supports four roles within a **single application**; a fifth role, Customer,
is mobile-only (Flutter) and is never exposed here.

### Admin

Administrators manage the overall platform, including:

* User accounts (create/edit/deactivate)
* Staff accounts (create/edit/deactivate)
* Legacy content moderation & report review screens

### Manager (bakery shop manager)

Managers run day-to-day bakery operations:

* Product management (list/create/edit/delete)
* Order management (list, view detail, update status)
* Payment management + monthly cash flow report
* Expense vouchers (create/update/cancel, report by category/month)
* Supplier debt overview
* Supplier management
* Inventory management (stock levels, low-stock alerts, transaction history)
* Shrinkage management (write-off notes, waste report)

### Staff (shop-floor staff)

Staff members handle the shop floor and back-office logistics:

* Order management (list, view detail, update status)
* Goods receipt management (create/view/update/cancel)
* Supplier management (view suppliers + receipt history)
* Stocktaking (create sessions, view history)
* Lot management (inventory by lot, expiry alerts)
* Inventory management
* Shrinkage management

### Bakerstaff (recipe authors)

Bakerstaff is a full web role (not a mobile-only placeholder) focused on recipe content:

* Recipe list, upload (multi-step, with images/video per step), and editing
* AI video generation from recipe content, with status tracking
* Comment management (view & reply to recipe comments)
* Rating overview per recipe

---

## 🧩 System Overview

The project uses a distributed architecture with a frontend application communicating with multiple backend services.

```text
                         ┌─────────────────────┐
                         │      React App      │
                         │                     │
                         │ Bakerstaff / Manager│
                         │    Staff / Admin    │
                         └──────────┬──────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │     API Layer       │
                         └──────────┬──────────┘
                                    │
                   ┌────────────────┴────────────────┐
                   │                                 │
                   ▼                                 ▼
          ┌─────────────────┐              ┌─────────────────┐
          │   .NET Backend  │              │  Spring Boot    │
          │     Service     │              │     Service     │
          └─────────────────┘              └─────────────────┘
                   │                                 │
                   └────────────────┬────────────────┘
                                    │
                                    ▼
                           Data & AI Services
```

The frontend remains a **single React application** regardless of the user's role.

Roles are handled through authentication and authorization instead of being encoded directly into the URL structure.

---

## 💻 Frontend Technology

The frontend is built with:

* **React**
* **TypeScript**
* **Vite**
* **Tailwind CSS**
* **shadcn/ui**

The project follows a component-based architecture to keep the codebase modular, reusable, and maintainable.

Example structure:

```text
src/
├── assets/
├── components/
│   ├── common/
│   ├── layout/
│   └── ui/
│
├── features/
│   ├── auth/
│   ├── recipes/
│   ├── marketplace/
│   ├── tutorials/
│   ├── ai/
│   ├── manager/
│   ├── staff/
│   ├── bakerstaff/
│   └── admin/
│
├── hooks/
├── lib/
├── mocks/
├── pages/
├── routes/
├── services/
├── types/
├── utils/
│
├── App.tsx
└── main.tsx
```

---

## ⚙️ Backend

The system uses multiple backend technologies:

* **.NET**
* **Spring Boot**

Backend responsibilities can be separated into different services while exposing APIs consumed by the React frontend.

The frontend does not depend directly on the backend implementation technology and communicates with backend services through HTTP APIs.

---

## 🧪 Mock Data

During frontend development, mock data can be used before backend APIs are fully available.

```text
src/mocks/
├── recipes.mock.ts
├── products.mock.ts
├── users.mock.ts
├── stores.mock.ts
└── tutorials.mock.ts
```

Shared TypeScript interfaces and domain models should remain separate from mock data so they can later be reused with real API responses.

---

## 🔐 Environment Variables

Environment-specific configuration should be stored in `.env` files.

Example:

```env
VITE_API_BASE_URL=
VITE_DOTNET_API_URL=
VITE_SPRING_API_URL=
```

Create a `.env.example` file containing the required variables without exposing credentials or sensitive information.

---

## 🚀 Getting Started

### Prerequisites

Make sure the following tools are installed:

```text
Node.js
npm
Git
```

### Clone the Repository

```bash
git clone <repository-url>
cd <project-folder>
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env` file based on:

```text
.env.example
```

Then configure the required backend API URLs.

### Start Development Server

```bash
npm run dev
```

The Vite development server will start locally.

---

## 📜 Available Scripts

```bash
npm run dev
```

Start the development server.

```bash
npm run build
```

Create a production build.

```bash
npm run preview
```

Preview the production build locally.

```bash
npm run lint
```

Run project linting.

---

## 🎯 Project Goals

The project aims to create more than a traditional recipe website.

It combines:

**Learning + Artificial Intelligence + Video Tutorials + Marketplace**

into a unified baking ecosystem.

The platform helps users move through the complete baking journey:

```text
Discover
   ↓
Learn
   ↓
Prepare
   ↓
Purchase Ingredients
   ↓
Bake
   ↓
Verify
   ↓
Improve
```

By integrating AI with educational content and ingredient commerce, the system aims to make baking more accessible, personalized, and convenient for both beginners and experienced bakers.

---

## 📌 Project Status

🚧 **Currently under development**

Features, architecture, and technical specifications may change during the development process.

---

## 👨‍💻 Development Team

Developed as a team project with responsibilities divided across:

* Frontend Development
* .NET Backend Development
* Spring Boot Backend Development
* AI / Machine Learning
* UI/UX Design
* Testing & Quality Assurance

---

## 📄 License

This project is developed for educational and academic purposes.
