import type { Db } from "../database/prisma";

export type NewNotification = {
  organizationId: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
};

export const notify = (db: Db, data: NewNotification) => db.notification.create({ data });
