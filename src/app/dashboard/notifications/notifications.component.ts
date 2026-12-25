import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NotificationApiService } from '../../service/notification-api.service';
import { ToastService } from '../../service/toast.service';
import { Notification, PaginatedResponse } from '../../interface/notification';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-dashboard-notifications',
  standalone: true,
  imports: [CommonModule, MatProgressSpinner, FormsModule],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class DashboardNotificationsComponent implements OnInit {
  notifications: Notification[] = [];
  loading = true;
  currentPage = 0;
  totalPages = 0;
  totalElements = 0;
  unreadCount = 0;
  filterType: 'ALL' | 'READ' | 'UNREAD' = 'ALL';
  pageSize = 10;
  pageSizeOptions = [5, 10, 20, 50];

  constructor(
    private notificationService: NotificationApiService,
    public toastService: ToastService,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.loadNotifications();
    this.loadUnreadCount();
  }

  loadNotifications(): void {
    this.loading = true;
    this.notificationService.getNotifications(this.currentPage, this.pageSize).subscribe({
      next: (response: PaginatedResponse<Notification>) => {
        this.notifications = response.content || [];
        this.totalPages = response.totalPages || 0;
        this.totalElements = response.totalElements || 0;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading notifications', err);
        this.notifications = [];
        this.loading = false;
      },
    });
  }

  loadUnreadCount(): void {
    this.notificationService.getUnreadCount().subscribe({
      next: (count) => {
        this.unreadCount = count;
      },
      error: () => {},
    });
  }

  get filteredNotifications(): Notification[] {
    return this.notifications.filter((notif) => {
      if (this.filterType === 'ALL') return true;
      if (this.filterType === 'READ') return notif.isRead;
      if (this.filterType === 'UNREAD') return !notif.isRead;
      return true;
    });
  }

  markAsRead(notificationId: number): void {
    this.notificationService.markAsRead(notificationId).subscribe({
      next: () => {
        this.loadNotifications();
        this.loadUnreadCount();
        this.toastService.add('Notification marked as read', 'success');
      },
      error: (err) => {
        console.error('Error marking notification as read', err);
      },
    });
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.loadNotifications();
        this.loadUnreadCount();
        this.toastService.add('All notifications marked as read', 'success');
      },
      error: (err) => {
        console.error('Error marking all as read', err);
        this.toastService.add('Failed to mark all as read', 'error');
      },
    });
  }

  deleteNotification(notificationId: number): void {
    if (confirm('Are you sure you want to delete this notification?')) {
      this.notificationService.deleteNotification(notificationId).subscribe({
        next: () => {
          this.loadNotifications();
          this.loadUnreadCount();
          this.toastService.add('Notification deleted', 'success');
        },
        error: (err) => {
          console.error('Error deleting notification', err);
          this.toastService.add('Failed to delete notification', 'error');
        },
      });
    }
  }

  pageChange(page: number): void {
    this.currentPage = page;
    this.loadNotifications();
  }

  pageSizeChange(): void {
    this.currentPage = 0;
    this.loadNotifications();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const total = this.totalPages;
    const current = this.currentPage;

    if (total <= 7) {
      for (let i = 0; i < total; i++) {
        pages.push(i);
      }
    } else {
      pages.push(0);
      if (current > 2) pages.push(-1); // separator

      const start = Math.max(1, current - 1);
      const end = Math.min(total - 2, current + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (current < total - 3) pages.push(-1); // separator
      pages.push(total - 1);
    }

    return pages;
  }

  getNotificationIcon(type: string): string {
    switch (type?.toLowerCase()) {
      case 'order': return 'fa-shopping-cart';
      case 'product': return 'fa-box';
      case 'user': return 'fa-user';
      case 'system': return 'fa-cog';
      case 'alert': return 'fa-exclamation-triangle';
      default: return 'fa-bell';
    }
  }

  getNotificationColor(type: string): string {
    switch (type?.toLowerCase()) {
      case 'order': return '#0d6efd';
      case 'product': return '#28a745';
      case 'user': return '#ffc107';
      case 'system': return '#6c757d';
      case 'alert': return '#dc3545';
      default: return '#17a2b8';
    }
  }
}
