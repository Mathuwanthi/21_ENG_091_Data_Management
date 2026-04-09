import express from "express";
import { recalculateAllBalances } from "../controllers/balanceController.js";

const router = express.Router();

router.post("/recalculate", recalculateAllBalances);

export default router;
