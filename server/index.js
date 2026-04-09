import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import connectDB from './db/db.js'
import authRouter from './routes/auth.js'
import customerRouter from './routes/customer.js';
import productRouter from './routes/product.js';
import transactionRouter from "./routes/transactions.js";
import paymentRouter from "./routes/payment.js";
import stockMovementRouter from "./routes/stockMovement.js";
import notificationsRoutes from "./routes/notifications.js";
import returnRouter from "./routes/returnRoutes.js";
import balanceRouter from "./routes/balances.js";
import { startMonitorJobs } from "./jobs/monitorNotifications.js";

dotenv.config()

connectDB()

startMonitorJobs();

const app = express()

const allowedOrigins = process.env.CORS_ORIGINS.split(',')

//Middleware & routes
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}))
app.use(express.json())

app.use('/api/auth', authRouter)
app.use('/api/customers', customerRouter);
app.use('/api/products', productRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/stock-movements", stockMovementRouter);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/returns", returnRouter);
app.use("/api/balances", balanceRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// Start server
const PORT = process.env.PORT || 8080
app.listen(PORT, () => {
  console.log(`Server is running on Port: ${PORT}`)
})