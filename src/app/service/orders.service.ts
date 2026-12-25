import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';

@Injectable({
  providedIn: 'root'
})
export class OrdersService {

  private apiUrl = '';

  constructor(private http: HttpClient,
    private authService: AuthService,
    private configService: ConfigService) {
      this.apiUrl = configService.getApiUri();
     }
  getUserOrders(status?: string, page = 0, pageSize = 10): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    let params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize);

    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<any>(`${this.apiUrl}/orders/user`, { headers, params });
  }

  getUserOrderById(orderId: number): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });
    return this.http.get<any>(`${this.apiUrl}/orders/user/${orderId}`, { headers });
  }

  cancelUserOrder(orderId: number): Observable<void> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    return this.http.post<void>(`${this.apiUrl}/orders/${orderId}/cancel`, {}, { headers });
  }
}
