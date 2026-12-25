import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable, Subject, interval } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { NotificationApiService } from './notification-api.service';

@Injectable({
  providedIn: 'root',
})
export class SocketService {
  private ws: WebSocket | null = null;
  private userId: string = '';
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimer: any = null;

  // BehaviorSubject لتتبع حالة الاتصال
  private isConnectedSubject = new BehaviorSubject<boolean>(false);
  public isConnected$: Observable<boolean> = this.isConnectedSubject.asObservable();

  // Subjects للأحداث الواردة
  private notificationCountSubject = new Subject<number>();
  public notificationCount$: Observable<number> = this.notificationCountSubject.asObservable();

  private newNotificationSubject = new Subject<any>();
  public newNotification$: Observable<any> = this.newNotificationSubject.asObservable();

  // Fallback polling
  private pollingActive = false;
  private pollingSubscription: any = null;

  constructor(
    private ngZone: NgZone,
    private configService: ConfigService,
    private authService: AuthService,
    private notificationApiService: NotificationApiService
  ) {}

  /**
   * إنشاء اتصال WebSocket مباشر (Raw WebSocket) مع الباكند
   * الباكند بيستخدم WebSocketNotificationHandler بيستقبل ?userId=X
   * إذا فشل الاتصال، يتم تفعيل Polling كـ fallback
   */
  public connect(): void {
    try {
      // تجنب إنشاء اتصال مكرر
      if (this.ws?.readyState === WebSocket.OPEN) {
        return;
      }

      const token = this.authService.getToken();
      const baseUrl = this.configService.getApiUrl();

      // تحويل URL من http إلى ws
      const wsUrl = baseUrl.replace('http', 'ws');

      // جلب بيانات المستخدم عشان نبعث userId كـ query parameter
      this.authService.loadProfile().subscribe({
        next: (user: any) => {
          const uid = user?.id;
          if (!uid) {
            console.warn('⚠️ معرف المستخدم غير متاح، لا يمكن الاتصال بـ WebSocket');
            this.startPollingFallback();
            return;
          }
          this.userId = String(uid);

          // بناء URL مع userId و token
          const wsPath = `${wsUrl}/ws-notifications?userId=${this.userId}`;
          console.log(`🔌 محاولة الاتصال بـ WebSocket على: ${wsPath}`);

          try {
            this.ws = new WebSocket(wsPath);
            this.ws.onopen = () => this.onWebSocketOpen();
            this.ws.onmessage = (event: MessageEvent) => this.onWebSocketMessage(event);
            this.ws.onerror = () => this.onWebSocketError();
            this.ws.onclose = () => this.onWebSocketClose();
          } catch (e) {
            console.error('❌ خطأ في إنشاء WebSocket:', e);
            this.startPollingFallback();
          }
        },
        error: (err) => {
          console.error('❌ فشل جلب بيانات المستخدم:', err);
          this.startPollingFallback();
        },
      });
    } catch (error) {
      console.error('❌ خطأ في الاتصال بـ WebSocket:', error);
      this.startPollingFallback();
    }
  }

  /**
   * عند نجاح الاتصال
   */
  private onWebSocketOpen(): void {
    console.log('✅ WebSocket متصل بنجاح (Raw WebSocket)');
    this.reconnectAttempts = 0;
    this.ngZone.run(() => {
      this.isConnectedSubject.next(true);
      this.stopPollingFallback();
    });
  }

  /**
   * عند وصول رسالة JSON من الباكند (NotificationDto)
   */
  private onWebSocketMessage(event: MessageEvent): void {
    try {
      const notification = JSON.parse(event.data as string);
      this.ngZone.run(() => {
        console.log('🔔 إشعار جديد عبر WebSocket:', notification?.title);
        // إرسال الإشعار الجديد
        this.newNotificationSubject.next(notification);
        // تحديث عدد الإشعارات غير المقروءة فوراُ
        this.notificationApiService.getUnreadCount().subscribe({
          next: (count: number) => {
            this.notificationCountSubject.next(count);
          },
          error: (err) => {
            console.warn('فشل جلب عدد الإشعارات بعد إشعار جديد:', err);
          },
        });
      });
    } catch (e) {
      console.error('❌ خطأ في قراءة رسالة WebSocket:', e);
    }
  }

  /**
   * عند حدوث خطأ في WebSocket
   */
  private onWebSocketError(): void {
    console.error('❌ خطأ في WebSocket');
    this.ngZone.run(() => {
      this.isConnectedSubject.next(false);
    });
  }

  /**
   * عند إغلاق WebSocket
   */
  private onWebSocketClose(): void {
    console.log('⚠️ WebSocket مغلق');
    this.ngZone.run(() => {
      this.isConnectedSubject.next(false);
    });

    // محاولة إعادة الاتصال
    this.attemptReconnect();
  }

  /**
   * محاولة إعادة الاتصال مع حد أقصى للمحاولات
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.warn('⛔ تم الوصول لحد أقصى إعادة الاتصال — سيتم تفعيل Polling كـ fallback');
      this.startPollingFallback();
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 10000);
    console.log(`🔄 محاولة إعادة الاتصال (${this.reconnectAttempts}/${this.maxReconnectAttempts}) بعد ${delay}ms...`);

    this.reconnectTimer = setTimeout(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        this.connect();
      }
    }, delay);
  }

  /**
   * تفعيل Polling كـ fallback عندما لا يعمل WebSocket
   */
  private startPollingFallback(): void {
    if (this.pollingActive) {
      return;
    }
    this.pollingActive = true;
    console.log('🔄 Polling مفعّل كـ fallback للإشعارات (كل 5 ثواني)');

    this.pollingSubscription = interval(5000).subscribe(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        // WebSocket شغال دلوقتي — نوقف polling
        this.stopPollingFallback();
        return;
      }
      // جلب عدد الإشعارات غير المقروءة
      this.notificationApiService.getUnreadCount().subscribe({
        next: (count: number) => {
          this.ngZone.run(() => {
            this.notificationCountSubject.next(count);
          });
        },
        error: (err) => {
          console.warn('فشل جلب عدد الإشعارات عبر Polling:', err);
        },
      });
    });
  }

  /**
   * إيقاف Polling fallback
   */
  private stopPollingFallback(): void {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
      this.pollingSubscription = null;
    }
    this.pollingActive = false;
    console.log('Polling تم إيقافه');
  }

  /**
   * إرسال رسالة إلى الخادم عبر WebSocket
   */
  public emit(destination: string, body: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(body));
    } else {
      console.warn('لا يمكن إرسال الرسالة: WebSocket غير متصل');
    }
  }

  /**
   * الاستماع لحدث معين (للتوافق مع الـ header.component)
   */
  public on(event: string): Observable<any> {
    if (event === 'notificationCount') {
      return this.notificationCount$;
    } else if (event === 'newNotification') {
      return this.newNotification$;
    }
    return new Observable((observer) => {
      console.warn(`حدث غير معروف: ${event}`);
    });
  }

  /**
   * إيقاف الاستماع (للتوافق مع الـ header.component)
   */
  public off(event: string): void {
    // لا حاجة لإلغاء الاشتراك الفردي
  }

  /**
   * قطع الاتصال بشكل صريح
   */
  public disconnect(): void {
    // إيقاف الـ polling
    this.stopPollingFallback();

    // إيقاف إعادة الاتصال
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts;

    // إغلاق WebSocket
    if (this.ws) {
      this.ws.onclose = null; // منع إعادة الاتصال التلقائي
      this.ws.close();
      this.ws = null;
    }
    this.isConnectedSubject.next(false);
  }

  /**
   * الحصول على حالة الاتصال الحالية
   */
  public getConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}
