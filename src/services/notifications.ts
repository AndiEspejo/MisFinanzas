import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { CreditCard } from '../types/finance';

// Configurar comportamiento de notificaciones
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Tipos de notificación
export type NotificationType =
  | 'cutoff_reminder'
  | 'payment_reminder'
  | 'budget_warning'
  | 'budget_exceeded';

// Solicitar permisos
export const requestNotificationPermissions = async (): Promise<boolean> => {
  if (!Device.isDevice) {
    console.log('Las notificaciones solo funcionan en dispositivos físicos');
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Permisos de notificación denegados');
    return false;
  }

  // Configurar canal para Android
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('finance-alerts', {
      name: 'Alertas Financieras',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6C63FF',
    });

    await Notifications.setNotificationChannelAsync('payment-reminders', {
      name: 'Recordatorios de Pago',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500],
      lightColor: '#FF4757',
    });
  }

  return true;
};

// Programar recordatorio de fecha de corte
export const scheduleCutOffReminder = async (
  card: CreditCard,
  daysBefore: number = 3
): Promise<string | null> => {
  try {
    // Cancelar notificación anterior para esta tarjeta
    await cancelCardNotifications(card.id, 'cutoff');

    const now = new Date();
    let cutOffDate = new Date(now.getFullYear(), now.getMonth(), card.cutOffDay);

    // Si la fecha de corte ya pasó este mes, programar para el próximo mes
    if (cutOffDate <= now) {
      cutOffDate = new Date(now.getFullYear(), now.getMonth() + 1, card.cutOffDay);
    }

    // Fecha de recordatorio (días antes)
    const reminderDate = new Date(cutOffDate);
    reminderDate.setDate(reminderDate.getDate() - daysBefore);
    reminderDate.setHours(9, 0, 0, 0); // 9:00 AM

    // Si la fecha de recordatorio ya pasó, no programar
    if (reminderDate <= now) {
      return null;
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '📅 Fecha de corte próxima',
        body: `Tu tarjeta ${card.name} (*${card.lastFourDigits}) tiene fecha de corte en ${daysBefore} días. Revisa tus gastos.`,
        data: {
          type: 'cutoff_reminder' as NotificationType,
          cardId: card.id,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderDate,
      },
    });

    return id;
  } catch (error) {
    console.error('Error programando recordatorio de corte:', error);
    return null;
  }
};

// Programar recordatorio de fecha de pago
export const schedulePaymentReminder = async (
  card: CreditCard,
  daysBefore: number = 3
): Promise<string | null> => {
  try {
    await cancelCardNotifications(card.id, 'payment');

    const now = new Date();
    let paymentDate = new Date(now.getFullYear(), now.getMonth(), card.paymentDueDay);

    if (paymentDate <= now) {
      paymentDate = new Date(now.getFullYear(), now.getMonth() + 1, card.paymentDueDay);
    }

    const reminderDate = new Date(paymentDate);
    reminderDate.setDate(reminderDate.getDate() - daysBefore);
    reminderDate.setHours(9, 0, 0, 0);

    if (reminderDate <= now) {
      return null;
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '💳 Pago de tarjeta próximo',
        body: `Tu tarjeta ${card.name} (*${card.lastFourDigits}) vence en ${daysBefore} días. Saldo actual: pendiente.`,
        data: {
          type: 'payment_reminder' as NotificationType,
          cardId: card.id,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderDate,
      },
    });

    return id;
  } catch (error) {
    console.error('Error programando recordatorio de pago:', error);
    return null;
  }
};

// Enviar alerta de presupuesto (inmediata)
export const sendBudgetWarningNotification = async (
  categoryName: string,
  percentUsed: number,
  isExceeded: boolean
): Promise<void> => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: isExceeded ? '🚨 Presupuesto excedido' : '⚠️ Alerta de presupuesto',
        body: isExceeded
          ? `Has excedido tu presupuesto de ${categoryName} (${Math.round(percentUsed * 100)}%)`
          : `Has usado el ${Math.round(percentUsed * 100)}% de tu presupuesto de ${categoryName}`,
        data: {
          type: isExceeded ? 'budget_exceeded' : ('budget_warning' as NotificationType),
          categoryName,
        },
      },
      trigger: null, // Inmediata
    });
  } catch (error) {
    console.error('Error enviando alerta de presupuesto:', error);
  }
};

// Cancelar notificaciones de una tarjeta específica
export const cancelCardNotifications = async (
  cardId: string,
  type: 'cutoff' | 'payment' | 'all'
): Promise<void> => {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();

    for (const notification of scheduled) {
      const data = notification.content.data as {
        cardId?: string;
        type?: NotificationType;
      };

      if (data?.cardId === cardId) {
        if (type === 'all') {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        } else if (type === 'cutoff' && data.type === 'cutoff_reminder') {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        } else if (type === 'payment' && data.type === 'payment_reminder') {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        }
      }
    }
  } catch (error) {
    console.error('Error cancelando notificaciones:', error);
  }
};

// Cancelar todas las notificaciones
export const cancelAllNotifications = async (): Promise<void> => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};

// Obtener notificaciones programadas
export const getScheduledNotifications = async () => {
  return Notifications.getAllScheduledNotificationsAsync();
};

// Programar todas las notificaciones para una tarjeta
export const scheduleAllCardReminders = async (
  card: CreditCard,
  cutOffDaysBefore: number = 3,
  paymentDaysBefore: number = 3
): Promise<void> => {
  await scheduleCutOffReminder(card, cutOffDaysBefore);
  await schedulePaymentReminder(card, paymentDaysBefore);
};

// Listener para cuando se recibe una notificación
export const addNotificationReceivedListener = (
  callback: (notification: Notifications.Notification) => void
) => {
  return Notifications.addNotificationReceivedListener(callback);
};

// Listener para cuando se toca una notificación
export const addNotificationResponseListener = (
  callback: (response: Notifications.NotificationResponse) => void
) => {
  return Notifications.addNotificationResponseReceivedListener(callback);
};
