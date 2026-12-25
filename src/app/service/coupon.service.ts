import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { Coupon, CouponRequest, CouponValidation } from '../interface/coupon';

@Injectable({
  providedIn: 'root',
})
export class CouponService {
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

  // Admin: Create a coupon
  createCoupon(request: CouponRequest): Observable<Coupon> {
    return this.http.post<Coupon>(`${this.baseUrl}/coupons`, request, {
      headers: this.getAuthHeaders(),
    });
  }

  // Admin: Update a coupon
  updateCoupon(id: number, request: CouponRequest): Observable<Coupon> {
    return this.http.put<Coupon>(`${this.baseUrl}/coupons/${id}`, request, {
      headers: this.getAuthHeaders(),
    });
  }

  // Admin: Delete a coupon
  deleteCoupon(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/coupons/${id}`, {
      headers: this.getAuthHeaders(),
    });
  }

  // Get coupon by ID
  getCoupon(id: number): Observable<Coupon> {
    return this.http.get<Coupon>(`${this.baseUrl}/coupons/${id}`);
  }

  // Admin: Get all coupons
  getAllCoupons(): Observable<Coupon[]> {
    return this.http.get<Coupon[]>(`${this.baseUrl}/coupons`, {
      headers: this.getAuthHeaders(),
    });
  }

  // Validate a coupon code
  validateCoupon(code: string, orderTotal: number): Observable<CouponValidation> {
    const params = new HttpParams()
      .set('code', code)
      .set('orderTotal', orderTotal.toString());

    return this.http.post<CouponValidation>(`${this.baseUrl}/coupons/validate`, {}, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  // Admin: Toggle coupon status
  toggleCouponStatus(id: number): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/coupons/${id}/toggle`, {}, {
      headers: this.getAuthHeaders(),
    });
  }

  // Admin: Toggle storefront banner visibility without changing coupon validity
  toggleCouponBanner(id: number): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/coupons/${id}/toggle-banner`, {}, {
      headers: this.getAuthHeaders(),
    });
  }
}
