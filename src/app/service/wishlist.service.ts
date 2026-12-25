import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from './auth.service';
import { WishlistItem } from '../interface/wishlist';
import { PaginatedResponse } from '../interface/notification';

@Injectable({
  providedIn: 'root',
})
export class WishlistService {
  private baseUrl: string;

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private authService: AuthService
  ) {
    this.baseUrl = this.configService.getApiUri();
  }

  // Event emitted after wishlist changes
  private wishlistChangedSubject = new Subject<void>();
  public wishlistChanged$ = this.wishlistChangedSubject.asObservable();

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    });
  }

  addToWishlist(productId: number): Observable<WishlistItem> {
    return this.http.post<WishlistItem>(
      `${this.baseUrl}/wishlist/products/${productId}`,
      {},
      { headers: this.getAuthHeaders() }
    ).pipe(
      tap(() => this.wishlistChangedSubject.next())
    );
  }

  removeFromWishlist(productId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/wishlist/products/${productId}`, {
      headers: this.getAuthHeaders(),
    }).pipe(
      tap(() => this.wishlistChangedSubject.next())
    );
  }

  getWishlist(page: number = 0, pageSize: number = 20): Observable<PaginatedResponse<WishlistItem>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PaginatedResponse<WishlistItem>>(`${this.baseUrl}/wishlist`, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  getWishlistCount(): Observable<number> {
    return this.http.get<number>(`${this.baseUrl}/wishlist/count`, {
      headers: this.getAuthHeaders(),
    });
  }

  isInWishlist(productId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.baseUrl}/wishlist/products/${productId}/check`, {
      headers: this.getAuthHeaders(),
    });
  }
}
