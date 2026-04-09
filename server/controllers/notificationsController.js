import Notification from "../models/Notification.js";

// Create a notification

export const createNotification = async (req, res) => {
  try {
    const { type, title, message, refType, refId, meta, uniqueKey } = req.body;

    if (uniqueKey) {
      let notif = await Notification.findOne({ uniqueKey });
      if (!notif) {
        notif = await Notification.create({ type, title, message, refType, refId, meta, uniqueKey });
      } else {
      }
      return res.status(201).json({ success: true, notification: notif, created: !notif.isNew });
    }

    const notification = await Notification.create({ type, title, message, refType, refId, meta, uniqueKey });
    res.status(201).json({ success: true, notification });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const skip = (page - 1) * limit;

    const notifications = await Notification.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Notification.countDocuments();

    res.json({
      success: true,
      notifications,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    res.status(500).json({ success: false });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ isRead: false });
    res.json({ success: true, count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const notif = await Notification.findByIdAndUpdate(id, { isRead: true }, { new: true });
    if (!notif) return res.status(404).json({ success: false, message: "Notification not found" });
    res.json({ success: true, notification: notif });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany({ isRead: false }, { isRead: true });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const id = req.params.id;

    await Notification.findByIdAndDelete(id);

    res.status(200).json({ success: true, message: "Notification deleted" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};