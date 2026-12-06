import { getUserById, createNotificationForUser } from "./db";
import type { NotificationPreferences } from "./types";

type NotifType = keyof NotificationPreferences;

const DEFAULT_PREFS: NotificationPreferences = {
  newAssignment:   true,
  sessionReminder: true,
  candidateUpdate: false,
  weeklyReport:    true,
};

/**
 * Send an in-app notification + email to a user, respecting their preferences.
 * The caller provides the email-sending function so this module stays template-agnostic.
 *
 * @param userId   Supabase user id
 * @param type     Which preference gate to check
 * @param inApp    In-app notification content
 * @param sendEmail  Async fn that actually sends the email — called with (to, name)
 */
export async function notifyUser(
  userId: string,
  type: NotifType,
  inApp: { message: string; link: string },
  sendEmail: (to: string, name: string) => Promise<void>
): Promise<void> {
  try {
    const user = await getUserById(userId);
    if (!user || user.disabled) return;

    const prefs: NotificationPreferences = { ...DEFAULT_PREFS, ...user.notificationPreferences };
    if (!prefs[type]) return;

    await Promise.allSettled([
      createNotificationForUser(userId, inApp.message, inApp.link),
      sendEmail(user.email, user.name),
    ]);
  } catch (err) {
    console.error(`[notify] ${type} failed for ${userId}:`, err);
  }
}
