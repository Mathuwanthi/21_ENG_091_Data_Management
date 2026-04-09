import express from "express";
import { createCustomer, getCustomers, getCustomerById, updateCustomer, deleteCustomer, checkCustomerName, getCustomerHistory } from "../controllers/customerController.js";

const router = express.Router();

router.post("/create", createCustomer);
router.get("/get", getCustomers);
router.get("/get/:id", getCustomerById);
router.put("/update/:id", updateCustomer);
router.delete("/delete/:id", deleteCustomer);
router.get("/check-name", checkCustomerName);
router.get("/history/:id", getCustomerHistory);

export default router;
