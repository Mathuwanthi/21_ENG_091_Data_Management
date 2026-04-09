import express from "express";
import { createPayment, getPayments, updatePayment, deletePayment, getPaymentsByCustomer, createPaymentInstant } from "../controllers/paymentController.js";

const router = express.Router();

router.post("/create", createPayment);
router.post("/create/instant", createPaymentInstant);
router.get("/get", getPayments);
router.put("/update/:id", updatePayment);
router.delete("/delete/:id", deletePayment);
router.get("/filter/:customerId", getPaymentsByCustomer);

export default router;
