import { Request, Response } from 'express';
import { Notification } from '../models/Notification';

export async function listNotifications(req: Request, res: Response): Promise<void> {
  const [items, unreadCount] = await Promise.all([
    Notification.find({ userId: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
    Notification.countDocuments({ userId: req.user!._id, read: false }),
  ]);

  res.json({ success: true, items, unreadCount });
}

export async function markNotificationRead(req: Request, res: Response): Promise<void> {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!._id },
    { $set: { read: true } },
  );
  res.json({ success: true });
}

export async function markAllNotificationsRead(req: Request, res: Response): Promise<void> {
  await Notification.updateMany(
    { userId: req.user!._id, read: false },
    { $set: { read: true } },
  );
  res.json({ success: true });
}
