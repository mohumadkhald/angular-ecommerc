import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationApiService } from '../../service/notification-api.service';
import { CouponNotificationDetails, Notification } from '../../interface/notification';
import { ToastService } from '../../service/toast.service';
import { AuthService } from '../../service/auth.service';
import { Router, RouterLink } from '@angular/router';
import { LanguageService } from '../../service/language.service';
import { NotificationDisplayService } from '../../service/notification-display.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class NotificationsComponent implements OnInit {
  notifications: Notification[] = [];
  unreadCount = 0;
  loading = true;
  page = 0;
  pageSize = 20;
  totalPages = 0;
  selectedCouponNotification: Notification | null = null;
  couponDetails: CouponNotificationDetails | null = null;
  couponDetailsLoading = false;
  couponDetailsLoadFailed = false;

  constructor(
    private notificationApiService: NotificationApiService,
    private toastService: ToastService,
    private authService: AuthService,
    private router: Router,
    public languageService: LanguageService,
    public notificationDisplayService: NotificationDisplayService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.loadNotifications();
  }

  loadNotifications() {
    this.loading = true;
    this.notificationApiService.getNotifications(this.page, this.pageSize).subscribe({
      next: (response) => {
        this.notifications = response.content;
        this.totalPages = response.totalPages;
        this.unreadCount = this.notifications.filter((n) => !n.isRead).length;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastService.add(this.languageService.t('notifications.loadFailed'), 'error');
      },
    });
  }

  markAsRead(notification: Notification) {
    if (notification.isRead) return;
    this.notificationApiService.markAsRead(notification.id).subscribe({
      next: () => {
        notification.isRead = true;
        this.unreadCount = Math.max(0, this.unreadCount - 1);
        this.toastService.add(this.languageService.t('notifications.markedAsRead'), 'success');
      },
      error: () => {
        this.toastService.add(this.languageService.t('notifications.markFailed'), 'error');
      },
    });
  }

  markAllAsRead() {
    this.notificationApiService.markAllAsRead().subscribe({
      next: () => {
        this.notifications.forEach((n) => (n.isRead = true));
        this.unreadCount = 0;
        this.toastService.add(this.languageService.t('notifications.allMarkedAsRead'), 'success');
      },
      error: () => {
        this.toastService.add(this.languageService.t('notifications.markFailed'), 'error');
      },
    });
  }

  deleteNotification(notification: Notification) {
    this.notificationApiService.deleteNotification(notification.id).subscribe({
      next: () => {
        this.notifications = this.notifications.filter((n) => n.id !== notification.id);
        if (!notification.isRead) this.unreadCount--;
        this.toastService.add(this.languageService.t('notifications.deleted'), 'success');
      },
      error: () => {
        this.toastService.add(this.languageService.t('notifications.deleteFailed'), 'error');
      },
    });
  }

  previousPage() {
    if (this.page > 0) {
      this.page--;
      this.loadNotifications();
    }
  }

  nextPage() {
    if (this.page < this.totalPages - 1) {
      this.page++;
      this.loadNotifications();
    }
  }

  actionLabel(notification: Notification): string {
    const target = this.notificationDisplayService.getTarget(notification);
    return target ? this.languageService.t(`notifications.view${target[0].toUpperCase()}${target.slice(1)}`) : '';
  }

  openCouponDetails(notification: Notification): void {
    if (!notification.isRead) this.markAsRead(notification);
    this.selectedCouponNotification = notification;
    this.couponDetails = null;
    this.couponDetailsLoadFailed = false;
    this.couponDetailsLoading = true;
    this.notificationApiService.getCouponDetails(notification.id).subscribe({
      next: (details) => {
        this.couponDetails = details;
        this.couponDetailsLoading = false;
      },
      error: () => {
        this.couponDetailsLoading = false;
        this.couponDetailsLoadFailed = true;
        this.toastService.add(this.languageService.t('notifications.couponDetailsLoadFailed'), 'error');
      },
    });
  }

  closeCouponDetails(): void {
    this.selectedCouponNotification = null;
    this.couponDetails = null;
    this.couponDetailsLoading = false;
    this.couponDetailsLoadFailed = false;
  }

  copyCouponCode(code: string): void {
    if (!navigator.clipboard) {
      this.toastService.add(this.languageService.t('notifications.couponCopyFailed'), 'error');
      return;
    }
    navigator.clipboard.writeText(code).then(
      () => this.toastService.add(this.languageService.t('notifications.couponCopied'), 'success'),
      () => this.toastService.add(this.languageService.t('notifications.couponCopyFailed'), 'error'),
    );
  }
}
