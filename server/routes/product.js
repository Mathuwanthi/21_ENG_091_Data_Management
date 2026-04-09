import express from "express";
import { createProduct, getProduct, getProductById, updateProduct, deleteProduct } from "../controllers/productController.js";

const router = express.Router();

router.post("/create", createProduct);
router.get("/get", getProduct);
router.get("/get/:id", getProductById);
router.put("/update/:id", updateProduct);   
router.delete("/delete/:id", deleteProduct);

export default router;
