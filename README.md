# Full Stack Webhook Subscription System

A complete full-stack webhook subscription system built with Node.js, Express, React, and PostgreSQL.

## Features
- User Authentication (JWT)
- Register and Manage Webhook Subscriptions
- Receive and Log Webhook Events in Realtime (Socket.IO)
- Automatic Retry Mechanism for Failed Deliveries (Max 3 attempts)
- Beautiful, responsive UI built with React and Tailwind CSS

## Prerequisites
- Node.js (v14 or higher)
- PostgreSQL database
- npm or yarn

## Database Setup
1. Ensure PostgreSQL is running
2. Create a new database named `webhook_db` (or whatever you prefer)
   ```sql
   CREATE DATABASE webhook_db;
   ```

## Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` directory based on the `.env` template provided or use this:
   ```env
   PORT=5000
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=webhook_db
   DB_USER=postgres
   DB_PASSWORD=YOUR_PASSWORD
   ```
   *Make sure to update DB_USER and DB_PASSWORD to match your PostgreSQL credentials.*
4. Start the backend server (this will automatically sync Sequelize models):
   ```bash
   npm start
   # or for development: npm run dev
   ```

## Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `frontend` directory:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```

## How to use the system
1. Open the frontend app (usually http://localhost:5173)
2. Register a new account and log in
3. Go to the dashboard and create a new webhook subscription
   - **Source URL:** Provide any URL (e.g. `https://api.github.com/events`)
   - **Callback URL:** Provide the URL where you want to receive events (e.g. `https://webhook.site/...`)
4. The system will give you a "Subscription ID" internally.

## Running the Webhook Simulator
To test receiving events and the realtime dashboard, you can use the included webhook simulator script.
1. Open a new terminal window
2. Navigate to the `backend` directory
3. Run the simulator script and pass your Subscription ID:
   ```bash
   node simulator.js <YOUR_SUBSCRIPTION_ID>
   ```
   *(You can find the Subscription ID by looking at the database or observing network requests in your browser).*
4. The script will send a simulated event every 10 seconds. You should see them appear instantly on your frontend dashboard!

## API Routes
### Auth
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user

### Webhooks
- `POST /api/webhooks/subscribe` - Create a new subscription
- `GET /api/webhooks` - List all subscriptions
- `DELETE /api/webhooks/:id` - Cancel a subscription
- `POST /api/webhooks/events/:subscriptionId` - Receive an event from a source

### Events
- `GET /api/events` - Get all events for a user's subscriptions
