import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { DashboardStats } from '../interface/dashboard-stats';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private baseUrl: string;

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

  testAdminAccess(): Observable<string> {
    return this.http.get<string>(`${this.baseUrl}/admin/test`, {
      headers: this.getAuthHeaders(),
      responseType: 'text' as 'json',
    });
  }

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.baseUrl}/admin/dashboard`, {
      headers: this.getAuthHeaders(),
    });
  }
}
