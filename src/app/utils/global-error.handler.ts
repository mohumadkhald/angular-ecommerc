import { Injectable, ErrorHandler, NgZone } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ToastService } from '../service/toast.service';

@Injectable({
  providedIn: 'root',
})
export class GlobalErrorHandler implements ErrorHandler {
  constructor(
    private toastService: ToastService,
    private ngZone: NgZone
  ) {}

  handleError(error: unknown): void {
    const errorMessage = this.extractErrorMessage(error);

    // Log to console for debugging
    console.error('🔴 Global Error:', errorMessage, error);

    // Error toasts are automatically reported centrally by ToastService.
    this.ngZone.run(() => {
      this.toastService.add(
        `حدث خطأ غير متوقع: ${errorMessage.substring(0, 100)}`,
        'error',
        error
      );
    });
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const status = error.status;
      const statusText = error.statusText;
      const message = error.error?.message || error.error?.error || '';

      if (status === 0) {
        return 'فشل الاتصال بالخادم. تأكد من اتصالك بالإنترنت.';
      }
      if (status === 401) {
        return 'جلستك انتهت. يرجى تسجيل الدخول مرة أخرى.';
      }
      if (status === 403) {
        return 'ليس لديك صلاحية للوصول.';
      }
      if (status === 404) {
        return 'الصفحة المطلوبة غير موجودة.';
      }
      if (status >= 500) {
        return 'خطأ في الخادم. يرجى المحاولة لاحقاً.';
      }

      return `خطأ ${status} ${statusText}: ${message}`;
    }

    if (error instanceof Error) {
      return error.message;
    }

    if (typeof error === 'string') {
      return error;
    }

    return String(error);
  }
}
