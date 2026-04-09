import express from "express";
import { createReturn, getReturns, getCustomerTransactions, getReturnById, updateReturn, deleteReturn } from "../controllers/returnController.js";

const router = express.Router();

router.post("/create", createReturn);
router.get("/get", getReturns);
router.get("/customer/:customerId/transactions", getCustomerTransactions);
router.get("/:id", getReturnById);
router.put("/update/:id", updateReturn);
router.delete("/delete/:id", deleteReturn);

export default router;
