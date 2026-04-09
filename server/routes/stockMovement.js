import express from "express";
import { createMultipleStockMovements, getStockMovements, deleteStockMovement } from "../controllers/stockMovementController.js";

const router = express.Router();

router.post("/create-multiple", createMultipleStockMovements);
router.get("/get", getStockMovements);
router.delete("/delete/:id", deleteStockMovement);

export default router;
