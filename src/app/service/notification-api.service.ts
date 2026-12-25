import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { CouponNotificationDetails, Notification, PaginatedResponse } from '../interface/notification';

@Injectable({
  providedIn: 'root',
})
export class NotificationApiService {
  private baseUrl: string;

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private authService: AuthService
  ) {
    this.baseUrl = this.configService.getApiUri();
  }

  // Event emitted after notification changes
  private notificationChangedSubject = new Subject<void>();
  public notificationChanged$ = this.notificationChangedSubject.asObservable();

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    });
  }

  getNotifications(page: number = 0, pageSize: number = 20): Observable<PaginatedResponse<Notification>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PaginatedResponse<Notification>>(`${this.baseUrl}/notifications`, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  getUnreadCount(): Observable<number> {
    return this.http.get<number>(`${this.baseUrl}/notifications/unread/count`, {
      headers: this.getAuthHeaders(),
    });
  }

  getCouponDetails(notificationId: number): Observable<CouponNotificationDetails> {
    return this.http.get<CouponNotificationDetails>(`${this.baseUrl}/notifications/${notificationId}/coupon`, {
      headers: this.getAuthHeaders(),
    });
  }

  markAsRead(notificationId: number): Observable<void> {
    return this.http.patch<void>(
      `${this.baseUrl}/notifications/${notificationId}/read`,
      {},
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(() => this.notificationChangedSubject.next())
    );
  }

  markAllAsRead(): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/notifications/read-all`, {}, {
      headers: this.getAuthHeaders(),
    }).pipe(
      tap(() => this.notificationChangedSubject.next())
    );
  }

  deleteNotification(notificationId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/notifications/${notificationId}`, {
      headers: this.getAuthHeaders(),
    }).pipe(
      tap(() => this.notificationChangedSubject.next())
    );
  }
}
