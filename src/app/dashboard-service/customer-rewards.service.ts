import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  GiftCouponRequest,
  GiftCouponResponse,
  RewardsPage,
  TopCustomer,
} from '../interface/top-customer';
import { AuthService } from '../service/auth.service';
import { ConfigService } from '../service/config.service';

@Injectable({ providedIn: 'root' })
export class CustomerRewardsService {
  private readonly baseUrl: string;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    configService: ConfigService,
  ) {
    this.baseUrl = `${configService.getApiUri()}/admin/rewards`;
  }

  getTopCustomers(page: number, size: number): Observable<RewardsPage<TopCustomer>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<RewardsPage<TopCustomer>>(`${this.baseUrl}/top-customers`, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  sendGiftCoupon(userId: number, request: GiftCouponRequest): Observable<GiftCouponResponse> {
    return this.http.post<GiftCouponResponse>(`${this.baseUrl}/${userId}/coupon`, request, {
      headers: this.getAuthHeaders(),
    });
  }

  private getAuthHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });
  }
}