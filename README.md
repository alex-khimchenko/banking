# Mini Banking Platform

A simplified banking platform demonstrating financial transaction handling, double-entry bookkeeping, and a clean user interface.

## Github Link
  - https://github.com/alex-khimchenko/banking

## Demo

 - Application(deployed to Vercel): https://banking-opal-eight.vercel.app/ 
 - Backend API(deployed to Render): https://banking-oawl.onrender.com

## Tech Stack

### Backend
- **Framework**: NestJS (Node.js)
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Authentication**: JWT with Passport
- **Architecture**: RESTful API

### Frontend
- **Framework**: Next.js 14 (React 19)
- **Styling**: Tailwind CSS
- **State Management**: React Context API
- **Language**: TypeScript

## Features

✅ **Double-Entry Ledger System**
- All transactions maintain balanced ledger entries (sum = 0)
- Ledger serves as authoritative audit trail
- Account balances synchronized with ledger entries

✅ **User Management**
- JWT-based authentication
- Pre-seeded test users with initial balances
- Secure password hashing with bcrypt

✅ **Financial Operations**
- Transfer money between users (same currency)
- Currency exchange (USD ↔ EUR)
- Real-time balance validation
- Concurrent transaction handling with pessimistic locking

✅ **Transaction History**
- Filterable by type (Transfer/Exchange)
- Pagination support
- Complete audit trail

## Database Design

### Double-Entry Ledger System

The system implements a proper double-entry bookkeeping system:

**Key Tables:**
- `users`: User accounts and credentials
- `accounts`: User currency accounts (USD and EUR) with balances
- `ledger`: Ledger entries (double-entry records)
- `transactions`: High-level transaction records for user-facing history

**Double-Entry Example:**

Transfer $50 from User A to User B:
```
| Account      | Amount  |
|--------------|---------|
| User A (USD) | -50.00  |
| User B (USD) | +50.00  |
| SUM          |   0.00  | ✓ Balanced
```

Exchange $100 to €92 for User A:
```
| Account      | Amount   |
|--------------|----------|
| User A (USD) | -100.00  |
| User A (EUR) |  +92.00  |
| SUM          |    0.00  | ✓ Balanced (different currencies)
```

**Balance Consistency:**
- Account balances are maintained for performance
- Balances are updated atomically within database transactions
- Pessimistic locking prevents race conditions
- All operations are wrapped in transactions to prevent partial completion

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

### Backend Setup

1. **Navigate to backend directory:**
```bash
cd backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment:**
```bash
cp .env.example .env
```

Edit `.env` with your database credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=banking
JWT_SECRET=your-super-secret-jwt-key
```

4. **Create database:**
```bash
psql -U postgres
CREATE DATABASE banking;
\q
```

5. **Run the application:**
```bash
npm run start:dev
```

The backend will start on `http://localhost:3001` and automatically create tables using TypeORM synchronize.

6. **Seed test users:**
```bash
npm run seed
```

This creates 3 test users:
- alice@example.com / password123 (USD: $1000, EUR: €500)
- bob@example.com / password123 (USD: $1000, EUR: €500)
- charlie@example.com / password123 (USD: $1000, EUR: €500)

### Frontend Setup

1. **Navigate to frontend directory:**
```bash
cd frontend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment:**
```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

4. **Run the application:**
```bash
npm run dev
```

The frontend will start on `http://localhost:3000`

### Access the Application

1. Open `http://localhost:3000`
2. Log in with any test user credentials
3. Start transferring and exchanging!

## API Endpoints

### Authentication
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user info

### Accounts
- `GET /accounts` - List user's accounts with balances
- `GET /accounts/:id/balance` - Get specific account balance

### Transactions
- `POST /transactions/transfer` - Transfer money between users
- `POST /transactions/exchange` - Exchange currency
- `GET /transactions` - List transactions with filters

**Query Parameters for GET /transactions:**
- `type`: Filter by type (TRANSFER or EXCHANGE)
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

## API Examples

### Transfer Money
```bash
curl -X POST http://localhost:3001/transactions/transfer \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "recipientUserId": "uuid-of-recipient",
    "currency": "USD",
    "amount": 50.00
  }'
```

### Exchange Currency
```bash
curl -X POST http://localhost:3001/transactions/exchange \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fromCurrency": "USD",
    "toCurrency": "EUR",
    "amount": 100.00
  }'
```

## Exchange Rate

Fixed exchange rate: **1 USD = 0.92 EUR**

The system automatically calculates converted amounts and maintains precision to 2 decimal places.

## Security Features

- JWT authentication for all protected routes
- Password hashing with bcrypt (10 rounds)
- Input validation on both frontend and backend
- Pessimistic locking for concurrent transactions
- CORS configuration for frontend access

## Transaction Integrity

The system ensures:
- **Atomicity**: All or nothing - transactions either complete fully or roll back
- **Consistency**: Balances always match ledger entries
- **Isolation**: Concurrent transactions don't interfere (pessimistic locks)
- **Durability**: Committed transactions are permanent

## Error Handling

The application handles:
- Insufficient funds
- Invalid recipient
- Negative amounts
- Concurrent transaction conflicts
- Network errors
- Authentication failures

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── accounts/         # Account management
│   │   ├── auth/             # Authentication
│   │   ├── ledger/           # Double-entry ledger
│   │   ├── transactions/     # Transaction operations
│   │   ├── users/            # User management
│   │   ├── database/seeds/   # Database seeders
│   │   ├── app.module.ts     # Root module
│   │   └── main.ts           # Application entry
│   └── package.json
│
├── frontend/
│   ├── app/
│   │   ├── dashboard/        # Dashboard page
│   │   ├── login/            # Login page
│   │   ├── transfer/         # Transfer page
│   │   ├── exchange/         # Exchange page
│   │   ├── transactions/     # Transaction history
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # Home page
│   ├── components/           # Reusable components
│   ├── lib/                  # Utilities (API client, Auth context)
│   └── package.json
│
└── README.md
```

## Testing the Application

### Manual Testing Flow

1. **Login**
   - Use any test user credentials
   - Verify JWT token is stored

2. **View Dashboard**
   - Check account balances (USD: $1000, EUR: €500)
   - Verify recent transactions display

3. **Transfer Money**
   - Transfer $50 to another user
   - Verify balance decreases
   - Check recipient's balance increases
   - View transaction in history

4. **Exchange Currency**
   - Exchange $100 to EUR
   - Verify USD balance decreases by $100
   - Verify EUR balance increases by $92
   - Check exchange rate display (1 USD = 0.92 EUR)

5. **Transaction History**
   - View all transactions
   - Filter by type (Transfer/Exchange)
   - Test pagination
   - Verify transaction details

### Concurrent Transactions

The system handles concurrent operations safely:
- Multiple users can transact simultaneously
- Pessimistic locking prevents race conditions
- Balances remain consistent

## Troubleshooting

### Backend won't start
- Ensure PostgreSQL is running
- Verify database credentials in `.env`
- Check if port 3001 is available

### Frontend can't connect to backend
- Verify backend is running on port 3001
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Ensure CORS is configured correctly

### Transactions fail
- Check user has sufficient balance
- Verify recipient user ID is valid (UUID format)
- Ensure authentication token is valid

## Future Enhancements

- [ ] Docker containerization
- [ ] Real-time updates with WebSockets
- [ ] Multi-currency support beyond USD/EUR
- [ ] Transaction limits and daily caps
- [ ] Email notifications
- [ ] Audit log viewer
- [ ] Balance reconciliation endpoint
- [ ] API documentation with Swagger

## License

ISC

## Author

Mini Banking Platform - Assessment Project
