import express from "express";
import {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  getTransactionsByCustomer,
} from "../controllers/transactionsController.js";

const router = express.Router();

router.post("/add", createTransaction);
router.get("/get", getAllTransactions);
router.get("/get/:id", getTransactionById);
router.put("/update/:id", updateTransaction);
router.delete("/delete/:id", deleteTransaction);
router.get("/filter/:customerId", getTransactionsByCustomer);

export default router;