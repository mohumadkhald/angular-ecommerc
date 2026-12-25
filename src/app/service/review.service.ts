import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { Review, ReviewRequest } from '../interface/review';
import { PaginatedResponse } from '../interface/notification';

@Injectable({
  providedIn: 'root',
})
export class ReviewService {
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

  createReview(productId: number, request: ReviewRequest): Observable<Review> {
    return this.http.post<Review>(
      `${this.baseUrl}/reviews/products/${productId}`,
      request,
      { headers: this.getAuthHeaders() }
    );
  }

  updateReview(productId: number, reviewId: number, request: ReviewRequest): Observable<Review> {
    return this.http.put<Review>(
      `${this.baseUrl}/reviews/${reviewId}/products/${productId}`,
      request,
      { headers: this.getAuthHeaders() }
    );
  }

  deleteReview(reviewId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/reviews/${reviewId}`, {
      headers: this.getAuthHeaders(),
    });
  }

  getReviewsByProduct(productId: number, page: number = 0, pageSize: number = 10): Observable<PaginatedResponse<Review>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PaginatedResponse<Review>>(
      `${this.baseUrl}/reviews/products/${productId}`,
      { params }
    );
  }

  getAverageRating(productId: number): Observable<number | null> {
    return this.http.get<number | null>(`${this.baseUrl}/reviews/products/${productId}/average`);
  }

  getReviewCount(productId: number): Observable<number> {
    return this.http.get<number>(`${this.baseUrl}/reviews/products/${productId}/count`);
  }
}
