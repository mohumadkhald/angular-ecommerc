import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';
import { IssueService } from './issue.service';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  toastMessages: { message: string, type: 'success' | 'error' | 'warning' }[] = [];
  timeoutMap = new Map<string, any>();
  removeDelay = 8000; // Initial delay for the first message
  incrementDelay = 3000; // Incremental delay for each subsequent message
  private errorReportTimes: number[] = [];
  private readonly maxErrorReportsPerMinute = 10;

  constructor(
    private issueService: IssueService,
    private authService: AuthService
  ) {}

  // Single method for adding messages of any type
  add(message: string, type: 'success' | 'error' | 'warning', error?: unknown) {
    this.toastMessages.push({ message, type });
    this.setAutoRemove(message, type);

    if (type === 'error') {
      this.reportErrorToast(message, error);
    }
  }

  private reportErrorToast(message: string, error?: unknown): void {
    if (!this.authService.isLoggedIn()) {
      return;
    }

    const now = Date.now();
    this.errorReportTimes = this.errorReportTimes.filter((time) => now - time < 60000);
    if (this.errorReportTimes.length >= this.maxErrorReportsPerMinute) {
      console.warn('Error toast report limit reached; skipping automatic issue report.');
      return;
    }
    this.errorReportTimes.push(now);

    const errorContext = this.getErrorContext(error);
    const currentLocation = this.getCurrentLocation();
    const browserInfo = typeof navigator === 'undefined'
      ? 'Browser information unavailable'
      : `${navigator.userAgent}; language=${navigator.language}; viewport=${typeof window === 'undefined' ? 'unknown' : `${window.innerWidth}x${window.innerHeight}`}`;

    this.issueService.reportAutoError({
      message: message.substring(0, 1000),
      stack: errorContext.stack,
      details: [
        'Automatically reported from an error toast.',
        `Occurred at: ${new Date(now).toISOString()}`,
        `Page: ${currentLocation}`,
        errorContext.details,
      ].filter(Boolean).join('\n'),
      url: currentLocation,
      browserInfo,
    }).subscribe({
      error: (reportError) => {
        // Reporting failures must not produce another error toast or an infinite loop.
        console.warn('Failed to automatically report error toast:', reportError);
      },
    });
  }

  private getErrorContext(error?: unknown): { stack?: string; details: string } {
    if (error instanceof HttpErrorResponse) {
      const responseBody = this.stringifyError(error.error);
      return {
        stack: error.error instanceof Error ? error.error.stack : undefined,
        details: [
          `HTTP status: ${error.status}`,
          error.statusText && `HTTP status text: ${error.statusText}`,
          error.url && `Request URL: ${this.removeQueryParameters(error.url)}`,
          responseBody && `Server response: ${responseBody}`,
        ].filter(Boolean).join('\n'),
      };
    }

    if (error instanceof Error) {
      return {
        stack: error.stack,
        details: `${error.name}: ${error.message}`,
      };
    }

    if (error !== undefined && error !== null) {
      return { details: this.stringifyError(error) };
    }

    return { details: 'No technical error object was supplied; the toast message is the available detail.' };
  }

  private stringifyError(error: unknown): string {
    if (typeof error === 'string') {
      return error;
    }

    try {
      return JSON.stringify(error) || String(error);
    } catch {
      return String(error);
    }
  }

  private getCurrentLocation(): string {
    if (typeof window === 'undefined') {
      return 'Unknown page';
    }

    return `${window.location.origin}${window.location.pathname}`;
  }

  private removeQueryParameters(url: string): string {
    try {
      const parsedUrl = new URL(url, typeof window === 'undefined' ? undefined : window.location.origin);
      return `${parsedUrl.origin}${parsedUrl.pathname}`;
    } catch {
      return url.split('?')[0];
    }
  }

  // Auto remove message after an incremental delay
  private setAutoRemove(message: string, type: string) {
    // Set the timeout for this message based on the current delay
    const timeoutId = setTimeout(() => this.remove(message, type), this.removeDelay);
    
    // Store the timeout ID for this message
    this.timeoutMap.set(message, timeoutId);
    
    // After removing the message, update the delay for the next message
    this.removeDelay += this.incrementDelay;
  }

  // Remove message from the list
  remove(message: string, type: string): void {
    const index = this.toastMessages.findIndex((msg) => msg.message === message && msg.type === type);
    if (index > -1) {
      this.toastMessages.splice(index, 1);
    }
  }

  // Get the background color based on message type
  getMessageColor(type: 'success' | 'error' | 'warning'): string {
    switch (type) {
      case 'error':
        return 'rgb(202, 23, 11)'; // Red for error
      case 'warning':
        return 'rgb(187, 117, 13)'; // Yellow for warning
      case 'success':
        return 'rgb(61, 106, 29)'; // Green for success
      default:
        return 'rgb(0, 0, 0)'; // Default (black) color if type is unknown
    }
  }
}
