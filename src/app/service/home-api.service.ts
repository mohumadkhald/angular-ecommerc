import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product } from '../interface/product';
import { ConfigService } from './config.service';

export interface ActiveCoupon {
  code: string;
  description?: string;
  discountType: string;
  discountValue: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
}

export interface HomePageData {
  featuredProducts?: Product[];
  bestDeals?: Product[];
  bestSellers?: Product[];
  highestRated?: Product[];
  recentlyAdded?: Product[];
  activeCoupons?: ActiveCoupon[];
}

@Injectable({
  providedIn: 'root'
})
export class HomeApiService {
  private baseUrl = '';

  constructor(private http: HttpClient, private configService: ConfigService) {
    this.baseUrl = this.configService.getApiUrl();
  }

  getHomePageData(): Observable<HomePageData> {
    return this.http.get<HomePageData>(`${this.baseUrl}/api/home`);
  }
}
