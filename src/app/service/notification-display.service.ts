import { Injectable } from '@angular/core';
import { LanguageService } from './language.service';
import { Notification } from '../interface/notification';

export type NotificationTarget = 'order' | 'product' | 'coupon' | 'issue' | null;

@Injectable({ providedIn: 'root' })
export class NotificationDisplayService {
  constructor(private languageService: LanguageService) {}

  getTitle(notification: Notification): string {
    const type = this.getType(notification);
    if (type === 'SYSTEM') {
      if (this.getIssueStatus(notification)) {
        return this.languageService.t('notifications.content.SYSTEM.issueStatusTitle');
      }
      if (notification.message?.includes('We received your issue report')) {
        return this.languageService.t('notifications.content.SYSTEM.issueTitle');
      }
      if (notification.message?.startsWith('تم تحديث حالة طلبك')) {
        return this.languageService.t('notifications.content.SYSTEM.orderTitle');
      }
    }
    return this.languageService.t(`notifications.content.${type}.title`);
  }

  getMessage(notification: Notification): string {
    const type = this.getType(notification);
    const issueStatus = this.getIssueStatus(notification);
    if (issueStatus) {
      const messageKey = type === 'ISSUE_STATUS_UPDATED'
        ? 'notifications.content.ISSUE_STATUS_UPDATED.message'
        : 'notifications.content.SYSTEM.issueStatusMessage';
      return this.languageService.tWithParams(messageKey, {
        issue: notification.title,
        status: this.languageService.t(`issues.status.${issueStatus}`),
      });
    }
    if (type === 'SYSTEM') {
      const issue = notification.message?.match(/We received your issue report "([\s\S]*?)" and will review it\./);
      if (issue) {
        return this.languageService.tWithParams('notifications.content.SYSTEM.message', { issue: issue[1] });
      }
      const orderStatus = notification.message?.match(/تم تحديث حالة طلبك #?(\d+) إلى (.+)$/u);
      if (orderStatus) {
        return this.languageService.tWithParams('notifications.content.SYSTEM.orderMessage', {
          id: orderStatus[1],
          status: this.languageService.t(`notifications.content.SYSTEM.status.${orderStatus[2].toUpperCase()}`),
        });
      }
      return this.languageService.t('notifications.content.DEFAULT.message');
    }
    return this.languageService.tWithParams(
      `notifications.content.${type}.message`,
      this.getMessageParams(notification, type),
    );
  }

  getTarget(notification: Notification): NotificationTarget {
    if (notification.type?.startsWith('ORDER_') && this.getOrderId(notification)) return 'order';
    if (['PRODUCT_DISCOUNT', 'WISHLIST_ADDED', 'NEW_REVIEW'].includes(notification.type)
      && this.getProductId(notification)) return 'product';
    if (notification.type === 'NEW_COUPON' && this.getRelatedEntityId(notification)) return 'coupon';
    if (this.getIssueId(notification)) return 'issue';
    return null;
  }

  getIssueId(notification: Notification): number | null {
    const isIssueNotification = this.getIssueStatus(notification) !== null
      || (notification.type === 'SYSTEM' && notification.message?.includes('We received your issue report'));
    return isIssueNotification ? this.getRelatedEntityId(notification) : null;
  }

  private getIssueStatus(notification: Notification): string | null {
    if (notification.type === 'ISSUE_STATUS_UPDATED') {
      return this.isIssueStatus(notification.message) ? notification.message : null;
    }
    const match = notification.type === 'SYSTEM'
      ? notification.message?.match(/^ISSUE_STATUS_UPDATED:(open|in_progress|resolved|closed)$/)
      : null;
    return match?.[1] ?? null;
  }

  private isIssueStatus(status: string): boolean {
    return ['open', 'in_progress', 'resolved', 'closed'].includes(status);
  }

  getOrderId(notification: Notification): number | null {
    const relatedId = this.getRelatedEntityId(notification);
    if (relatedId) return relatedId;
    const match = notification.message?.match(/#(\d+)/);
    return match ? Number(match[1]) : null;
  }

  getProductId(notification: Notification): number | null {
    return ['PRODUCT_DISCOUNT', 'WISHLIST_ADDED', 'NEW_REVIEW'].includes(notification.type)
      ? this.getRelatedEntityId(notification)
      : null;
  }

  private getType(notification: Notification): string {
    const knownTypes = [
      'ORDER_CONFIRMED', 'ORDER_SHIPPED', 'ORDER_DELIVERED', 'ORDER_CANCELLED',
      'PRODUCT_DISCOUNT', 'NEW_COUPON', 'NEW_REVIEW', 'WISHLIST_ADDED', 'ISSUE_STATUS_UPDATED', 'WELCOME', 'SYSTEM',
    ];
    return knownTypes.includes(notification.type) ? notification.type : 'DEFAULT';
  }

  private getRelatedEntityId(notification: Notification): number | null {
    const id = Number(notification.relatedEntityId);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  private getMessageParams(notification: Notification, type: string): Record<string, string> {
    if (type === 'ORDER_CONFIRMED' || type === 'ORDER_SHIPPED'
      || type === 'ORDER_DELIVERED' || type === 'ORDER_CANCELLED') {
      return { id: String(this.getOrderId(notification) ?? '') };
    }

    if (type === 'PRODUCT_DISCOUNT' || type === 'WISHLIST_ADDED') {
      return { product: this.getProductName(notification) };
    }

    if (type === 'NEW_REVIEW') {
      const review = notification.message?.match(/^(.+?) قيّم منتجك (.+?) بتقييم (\d+(?:\.\d+)?) نجوم$/u);
      return {
        reviewer: review?.[1] ?? this.languageService.t('notifications.content.customer'),
        product: review?.[2] ?? this.languageService.t('notifications.content.product'),
        rating: review?.[3] ?? '',
      };
    }

    return {};
  }

  private getProductName(notification: Notification): string {
    const patterns = [
      /^(?:خصم على منتج|Discount on product)\s+(.+)$/i,
      /تمت إضافة (.+?) إلى قائمة المفضلة الخاصة بك/u,
      /تم تطبيق خصم .+?% على منتج (.+?) - السعر الجديد/u,
      /قيّم منتجك (.+?) بتقييم .+? نجوم$/u,
    ];

    for (const pattern of patterns) {
      const match = notification.title?.match(pattern) ?? notification.message?.match(pattern);
      if (match?.[1]) return match[1].trim();
    }
    return this.languageService.t('notifications.content.product');
  }
}