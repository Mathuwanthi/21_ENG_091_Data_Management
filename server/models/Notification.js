import mongoose from "mongoose";

const NotificationSchema = new mongoose.Schema({
  type: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  refType: { type: String },
  refId: { type: mongoose.Schema.Types.ObjectId, refPath: "refType" },
  meta: { type: mongoose.Schema.Types.Mixed },
  isRead: { type: Boolean, default: false },
  uniqueKey: { type: String, index: true, sparse: true },
}, { timestamps: true });

NotificationSchema.index({ isRead: 1, createdAt: -1 });

const Notification = mongoose.model("Notification", NotificationSchema);
export default Notification;