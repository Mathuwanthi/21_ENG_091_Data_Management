import express from "express";
import {
  createNotification,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from "../controllers/notificationsController.js";

const router = express.Router();

router.post("/create", createNotification);
router.get("/get", getNotifications);
router.get("/unread-count", getUnreadCount);
router.put("/mark-read/:id", markAsRead);
router.put("/mark-all-read", markAllAsRead);
router.delete("/delete/:id", deleteNotification);

export default router;