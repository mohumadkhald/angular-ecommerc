import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, expand, map, Observable, reduce } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { ConfigService } from '../service/config.service';

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  baseUrl: string = '';

  constructor(private http: HttpClient, private authService: AuthService,
    private configService: ConfigService) {
      this.baseUrl = configService.getApiUri();
  }
  private token = this.authService.getToken(); // Replace with your actual token

  getAllOrders(status?: string, page = 0, pageSize = 20, search?: string, from?: string, to?: string): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.token}`, // Replace with your actual token
    });
    let params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize);
    if (status) {
      params = params.set('status', status);
    }
    if (search?.trim()) {
      params = params.set('search', search.trim());
    }
    if (from) {
      params = params.set('from', from);
    }
    if (to) {
      params = params.set('to', to);
    }

    return this.http.get<any>(`${this.baseUrl}/orders`, { headers, params });
  }

  getAllOrdersForExport(status?: string, search?: string, from?: string, to?: string): Observable<any[]> {
    const exportPageSize = 100;
    return this.getAllOrders(status, 0, exportPageSize, search, from, to).pipe(
      expand((page) => {
        const currentPage = Number(page?.number ?? 0);
        const totalPages = Number(page?.totalPages ?? 1);
        return currentPage + 1 < totalPages
          ? this.getAllOrders(status, currentPage + 1, exportPageSize, search, from, to)
          : EMPTY;
      }),
      map((page) => Array.isArray(page) ? page : page?.content || []),
      reduce((orders, pageOrders) => orders.concat(pageOrders), [] as any[]),
    );
  }

  updateOrder(order: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/orders/${order.id}/status`, { status: order.status });
  }

  deleteOrder(orderId: number): Observable<any> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.token}`
    });

    return this.http.delete<any>(`${this.baseUrl}/orders/${orderId}`, { headers });
  }
}
