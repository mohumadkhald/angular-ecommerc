import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { Issue, IssueReport, PaginatedResponse } from '../interface/issue';

@Injectable({
  providedIn: 'root',
})
export class IssueService {
  private baseUrl: string;

  // Event emitted after issue changes
  private issueChangedSubject = new Subject<void>();
  public issueChanged$ = this.issueChangedSubject.asObservable();

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private authService: AuthService
  ) {
    this.baseUrl = this.configService.getApiUri();
  }

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    });
  }

  /**
   * إرسال بلاغ جديد من الليوزر
   */
  reportIssue(report: IssueReport): Observable<Issue> {
    const formData = new FormData();
    formData.append('title', report.title);
    formData.append('description', report.description);
    formData.append('type', report.type);
    formData.append('severity', report.severity);
    if (report.userEmail) formData.append('userEmail', report.userEmail);
    if (report.screenshot) formData.append('screenshot', report.screenshot);
    if (report.pageUrl) formData.append('pageUrl', report.pageUrl);

    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });

    return this.http.post<Issue>(`${this.baseUrl}/issues`, formData, { headers }).pipe(
      tap(() => this.issueChangedSubject.next())
    );
  }

  /**
   * إرسال خطأ تلقائي (Error reporting)
   */
  reportAutoError(error: {
    message: string;
    stack?: string;
    details?: string;
    url?: string;
    browserInfo?: string;
  }): Observable<Issue> {
    const errorDetails = [error.stack, error.details].filter(Boolean).join('\n\n');
    const payload = {
      title: `Auto Error: ${error.message.substring(0, 100)}`,
      description: [error.message, error.details && `\n\nContext:\n${error.details}`]
        .filter(Boolean)
        .join('')
        .substring(0, 2000),
      type: 'error' as const,
      severity: 'high' as const,
      errorTrace: errorDetails.substring(0, 4000) || undefined,
      pageUrl: error.url || window.location.href,
      browserInfo: error.browserInfo || navigator.userAgent,
    };

    return this.http.post<Issue>(`${this.baseUrl}/issues/auto-error`, payload, {
      headers: this.getAuthHeaders(),
    }).pipe(
      tap(() => this.issueChangedSubject.next())
    );
  }

  /**
   * جلب قائمة بلاغات الليوزر
   */
  getMyIssues(page: number = 0, pageSize: number = 20): Observable<PaginatedResponse<Issue>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PaginatedResponse<Issue>>(`${this.baseUrl}/issues/my-issues`, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  getMyIssueById(id: number): Observable<Issue> {
    return this.http.get<Issue>(`${this.baseUrl}/issues/my-issues/${id}`, {
      headers: this.getAuthHeaders(),
    });
  }

  /**
   * جلب تفاصيل بلاغ معين
   */
  getIssueById(id: number): Observable<Issue> {
    return this.http.get<Issue>(`${this.baseUrl}/issues/${id}`, {
      headers: this.getAuthHeaders(),
    });
  }

  /**
   * تحديث حالة البلاغ
   */
  updateIssueStatus(id: number, status: Issue['status']): Observable<Issue> {
    return this.http.patch<Issue>(
      `${this.baseUrl}/issues/${id}/status`,
      { status },
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(() => this.issueChangedSubject.next())
    );
  }

  /**
   * حذف بلاغ
   */
  deleteIssue(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/issues/${id}`, {
      headers: this.getAuthHeaders(),
    }).pipe(
      tap(() => this.issueChangedSubject.next())
    );
  }

  /**
   * جلب عدد البلاغات المفتوحة
   */
  getOpenIssuesCount(): Observable<number> {
    return this.http.get<number>(`${this.baseUrl}/issues/my-issues/open/count`, {
      headers: this.getAuthHeaders(),
    });
  }

  /**
   * جلب جميع البلاغات (للـ admin)
   */
  getAllIssues(page: number = 0, pageSize: number = 50, status?: Issue['status']): Observable<PaginatedResponse<Issue>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    const filteredParams = status ? params.set('status', status) : params;

    return this.http.get<PaginatedResponse<Issue>>(`${this.baseUrl}/issues`, {
      headers: this.getAuthHeaders(),
      params: filteredParams,
    });
  }

  /**
   * جلب عدد البلاغات حسب الحالة (للـ admin)
   */
  getIssuesStats(): Observable<{ open: number; inProgress: number; resolved: number; closed: number; total: number }> {
    return this.http.get<{ open: number; inProgress: number; resolved: number; closed: number; total: number }>(
      `${this.baseUrl}/issues/stats`,
      { headers: this.getAuthHeaders() }
    );
  }
}
