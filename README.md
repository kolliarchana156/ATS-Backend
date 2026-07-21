# Job Application Tracking System (ATS) - Enterprise Backend

A robust, multi-tenant API built with Node.js, Express, PostgreSQL, and Redis. This system implements a strict Role-Based Access Control (RBAC) architecture, enforces a unidirectional state machine for application workflows, and utilizes decoupled background workers for asynchronous task processing.

## 🏗 System Architecture

The architecture is split into three isolated layers running concurrently via Docker Compose:
1. **Synchronous API Layer:** Node.js/Express handling HTTP requests, RBAC validation, and database transactions.
2. **Data Persistence Layer:** PostgreSQL database with a strict Prisma ORM schema enforcing relational integrity.
3. **Asynchronous Processing Layer:** Redis message broker paired with a dedicated Node.js background worker process simulating email delivery.

### The State Machine
Application workflows are strictly enforced to prevent corrupted business states.
* **Valid Linear Flow:** `Applied` -> `Screening` -> `Interview` -> `Offer` -> `Hired`
* **Global Terminals:** An application can be transitioned to `Rejected` from *any* stage.
Invalid transitions (e.g., `Applied` directly to `Hired`) are caught by the business logic layer, rolling back database transactions and returning a `400 Bad Request`.

### Asynchronous Background Jobs
To ensure the API remains highly responsive (sub-100ms), no emails are sent on the main thread. 
When a candidate applies or a stage is updated, the API enqueues a lightweight payload to Redis. A separate worker container consumes this queue, processes the job, and appends a structured JSON log to `mock_emails.log`.

## 🚀 Setup & Execution

### Prerequisites
* Docker and Docker Compose installed on your local machine.

### Installation
1. Clone the repository and navigate into the directory.
2. Ensure you have the `.env` file configured (matches `.env.example`).
3. Boot the system:
   ```bash
   docker-compose up --build -d