import mongoose from 'mongoose';
import { NotificationType } from '@careerpilot/shared';
import { Notification } from '../models/Notification';

export async function createNotification(params: {
  userId: string | mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}): Promise<void> {
  try {
    await Notification.create({
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link || '',
      read: false,
    });
  } catch (err) {
    console.warn('Failed to create notification:', (err as Error).message);
  }
}
