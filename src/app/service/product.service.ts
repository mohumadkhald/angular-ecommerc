import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from "rxjs";
import { PaginatedResponse, Product, ProductSearchResponse } from "../interface/product";
import { ConfigService } from './config.service';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl: string;
  

  constructor(private http: HttpClient, private configService: ConfigService) {
    this.apiUrl = configService.getApiUri();
   }

  getProducts(subCategoryName: string, email: string, sortBy: string, sortDirection: string, minPrice: number, maxPrice: number, page: number, pageSize: any, colors: string[], sizes: string[], available: any, discountedOnly: boolean = false): Observable<PaginatedResponse<Product[]>> {
    let params = new HttpParams()
      .set('subCategory', subCategoryName)
      .set('sortBy', sortBy)
      .set('sortDirection', sortDirection)
      .set('minPrice', minPrice.toString())
      .set('maxPrice', maxPrice.toString())
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    if (email) {
      params = params.set('email', email);
    }
    if (available !== null) {
      params = params.set('available', available.toString());
    }
    if (discountedOnly) {
      params = params.set('discountedOnly', 'true');
    }

    colors.forEach(color => {
      params = params.append('color', color);
    });

    sizes.forEach(size => {
      params = params.append('size', size);
    });

    return this.http.get<PaginatedResponse<Product[]>>(`${this.apiUrl}/products`, { params })
      .pipe(map(response => response));
  }
  
  
  
  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/products/${id}`);
  }

  addProduct(formData: FormData): Observable<Product> {
    return this.http.post<Product>(`${this.apiUrl}/products`, formData);
  }

  editProduct(formData: FormData, id: number): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/products/${id}`, formData);
  }

  
  getProductsByCategoryAndProductName(categoryName: string, productName: string, sortBy: string, sortDirection: string, minPrice: number, maxPrice: number, page: number, pageSize: any, colors: string[], sizes: string[], available: any): Observable<PaginatedResponse<Product[]>>  {
    let params = new HttpParams()
      .set('sortBy', sortBy)
      .set('sortDirection', sortDirection)
      .set('minPrice', minPrice.toString())
      .set('maxPrice', maxPrice.toString())
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
      if (available !== null) {
        params = params.set('available', available.toString());
      }
  
    colors.forEach(color => {
      params = params.append('color', color);
    });
  
    sizes.forEach(size => {
      params = params.append('size', size);
    });
  
    return this.http.get<PaginatedResponse<Product[]>>(`${this.apiUrl}/products/${categoryName}/${productName}`, { params });
  }

  searchProducts(query: string, category: string | undefined, sortBy: string, sortDirection: string, minPrice: number, maxPrice: number, page: number, pageSize: number, colors: string[], sizes: string[], available: boolean | null): Observable<ProductSearchResponse> {
    let params = new HttpParams()
      .set('q', query.trim())
      .set('page', Math.max(page, 0).toString())
      .set('pageSize', Math.min(Math.max(pageSize, 1), 100).toString())
      .set('sortBy', sortBy)
      .set('sortDir', sortDirection)
      .set('minPrice', minPrice.toString())
      .set('maxPrice', maxPrice.toString());

    if (category && category.toLowerCase() !== 'all') {
      params = params.set('category', category);
    }
    if (available !== null) {
      params = params.set('available', available.toString());
    }

    colors.forEach(color => {
      params = params.append('colors', color);
    });
    sizes.forEach(size => {
      params = params.append('sizes', size.toUpperCase());
    });

    return this.http.get<ProductSearchResponse>(`${this.apiUrl}/search`, { params });
  }
  
  getProductsByCreatedBy(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/products/find/created-by`).pipe(map(response => response));
  }


  getRecommendationsProducts(id: number) {
    return this.http.get<Product[]>(`${this.apiUrl}/products/${id}/suggestion`).pipe(map(response => response));
  }

  getAllProducts(page: number = 0, pageSize: number = 20, inStock: boolean = true, notAvailable: boolean = true): Observable<Product[]> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());
    if (inStock !== null) {
      params = params.set('available', inStock.toString());
    }
    return this.http.get<any>(`${this.apiUrl}/products`, { params }).pipe(
      map(response => response.content || response)
    );
  }

}

