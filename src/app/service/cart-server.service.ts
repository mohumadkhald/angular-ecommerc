import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, OnInit } from '@angular/core';
import { BehaviorSubject, finalize, map, Observable, of, switchMap, tap, catchError, Subject } from 'rxjs';
import { CartItem } from '../interface/cat';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';

@Injectable({
  providedIn: 'root',
})
export class CartServerService {
  apiUrl: string;
  cartItems: CartItem[] = [];

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private configService: ConfigService,
  ) {
    this.apiUrl = configService.getApiUri();
  }

  private countSubject: BehaviorSubject<number> = new BehaviorSubject<number>(
    0,
  );
  public count$: Observable<number> = this.countSubject.asObservable();

  // Event emitted after cart changes (add, delete, clear)
  private cartChangedSubject = new Subject<void>();
  public cartChanged$ = this.cartChangedSubject.asObservable();

  setCount(count: number): void {
    this.countSubject.next(count);
  }

  // ✅ RETURN observable — do NOT subscribe here
  fetchCount(): Observable<number> {
    return this.http
      .get<number>(`${this.apiUrl}/cart/count`)
      .pipe(tap((count) => this.setCount(count ?? 0)));
  }

  getCart(): Observable<CartItem[]> {
    return this.http.get<CartItem[]>(`${this.apiUrl}/cart`).pipe(
      tap((res) => {
        this.cartItems = res;
      }),
      // After fetching cart, also fetch count
      switchMap((cart) =>
        this.fetchCount().pipe(
          map(() => cart) // return the original cart array
        )
      )
    );
  }


  getTotalPrice(): number {
    return this.cartItems.reduce((total, item) => total + item.totalPrice, 0);
  }

  getTotalDiscountedPrice(): number {
    return this.cartItems.reduce(
      (total, item) => total + item.totalPriceDiscounted,
      0,
    );
  }

  addToCart(product: any): Observable<number> {
    return this.http.post<void>(`${this.apiUrl}/cart`, product).pipe(
      tap(() => {
        // Find if the product already exists in cart
        const existingItem = this.cartItems.find(
          (item) =>
            item.ProductId === product.productId &&
            item.size === product.size &&
            item.color === product.color,
        );

        if (existingItem) {
          console.log(existingItem);
          // Already in cart → increase quantity
          existingItem.quantity = (existingItem.quantity || 1) + 1;
        } else {
          // Not in cart → add new item with quantity 1
          this.cartItems.push({ ...product, quantity: 1 });
        }
      }),
      switchMap(() => {
        // Fetch updated count from server after successful add
        return this.fetchCount();
      }),
      tap(() => {
        // Notify header that cart changed
        this.cartChangedSubject.next();
      }),
    );
  }

  deleteItem(itemId: number): Observable<void> {
    this.countSubject.next(this.countSubject.value - 1);
    return this.http.delete<void>(`${this.apiUrl}/cart/${itemId}`).pipe(
      tap(() => {
        this.fetchCount().subscribe();
        this.cartChangedSubject.next();
      })
    );
  }

  increaseQuantity(itemId: number) {
    const params = new HttpParams().set('state', 'INCREASE');

    return this.http.patch(
      `${this.apiUrl}/cart/${itemId}`,
      {},
      { params, responseType: 'text' },
    );
  }


  isUpdating: boolean = false;

  decreaseQuantity(itemId: number, qty: number): any {
    if (this.isUpdating) {
      // Return a harmless observable instead of undefined
      return of(null);
    }

    this.isUpdating = true;

    if (qty <= 1) {
      return this.deleteItem(itemId).pipe(
        finalize(() => this.isUpdating = false)
      );
    }

    const params = new HttpParams().set('state', 'DECREASE');
    return this.http.patch(
      `${this.apiUrl}/cart/${itemId}`,
      {},
      { params, responseType: 'text' }
    ).pipe(
      finalize(() => this.isUpdating = false)
    );
  }


  clearCart() {
    // Make HTTP DELETE request to clear the cart
    this.http.delete<void>(`${this.apiUrl}/cart`).subscribe(
      (res) => {
        // Clear the local cartItems array using splice
        this.countSubject.next(0);
        this.cartItems.splice(0, this.cartItems.length);
        this.cartChangedSubject.next();
      },
      (error) => { },
    );
  }

  getCountOfItems(): Observable<number> {
    return this.count$;
  }
}
