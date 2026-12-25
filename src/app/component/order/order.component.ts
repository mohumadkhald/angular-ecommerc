import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../service/auth.service';
import { OrdersService } from '../../service/orders.service';
import { LanguageService } from '../../service/language.service';
import { ToastService } from '../../service/toast.service';

type OrderStatusFilter = 'ALL' | 'PENDING' | 'SHIPPED' | 'DELIVERED' | 'CANCELED';

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './order.component.html',
  styleUrl: './order.component.css',
})
export class OrderComponent implements OnInit, OnDestroy {
  orders: any[] = [];
  private readonly orderItemIndexes: Record<string, number> = {};
  readonly statusFilters: { value: OrderStatusFilter; label: string }[] = [
    { value: 'ALL', label: 'orders.filters.all' },
    { value: 'PENDING', label: 'orders.filters.pending' },
    { value: 'SHIPPED', label: 'orders.filters.shipped' },
    { value: 'DELIVERED', label: 'orders.filters.delivered' },
    { value: 'CANCELED', label: 'orders.filters.canceled' },
  ];
  readonly pageSize = 10;
  selectedStatus: OrderStatusFilter = 'ALL';
  currentPage = 0;
  focusedOrderId: number | null = null;
  totalPages = 0;
  isAuthenticated = false;
  loading = false;
  loadError = false;
  cancellingOrderId: number | null = null;

  private previousLoginState: boolean | null = null;
  private authSubscription?: Subscription;
  private routeSubscription?: Subscription;
  private ordersRequestSubscription?: Subscription;
  private cancelRequestSubscription?: Subscription;

  constructor(
    private ordersService: OrdersService,
    private activatedRoute: ActivatedRoute,
    private authService: AuthService,
    public languageService: LanguageService,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    this.isAuthenticated = this.authService.isLoggedIn();
    this.previousLoginState = this.isAuthenticated;
    this.routeSubscription = this.activatedRoute.queryParamMap.subscribe((params) => {
      const requestedOrderId = Number(params.get('orderId'));
      this.focusedOrderId = Number.isSafeInteger(requestedOrderId) && requestedOrderId > 0
        ? requestedOrderId
        : null;
      this.currentPage = 0;
      this.orders = [];
      if (this.isAuthenticated) this.loadOrders();
    });

    this.authSubscription = this.authService.isLoggedIn$.subscribe((isLoggedIn) => {
      if (isLoggedIn === this.previousLoginState) {
        return;
      }

      this.previousLoginState = isLoggedIn;
      this.isAuthenticated = isLoggedIn;
      if (isLoggedIn) {
        this.currentPage = 0;
        this.loadOrders();
      } else {
        this.ordersRequestSubscription?.unsubscribe();
        this.cancelRequestSubscription?.unsubscribe();
        this.orders = [];
        this.totalPages = 0;
        this.currentPage = 0;
        this.loading = false;
        this.loadError = false;
        this.cancellingOrderId = null;
      }
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.routeSubscription?.unsubscribe();
    this.ordersRequestSubscription?.unsubscribe();
    this.cancelRequestSubscription?.unsubscribe();
  }

  getItemTotal(item: any): number {
    return this.getItemUnitPrice(item) * this.getItemQuantity(item);
  }

  getItemUnitPrice(item: any): number {
    if (item?.totalPrice !== null && item?.totalPrice !== undefined && Number.isFinite(Number(item.totalPrice))) {
      return Number(item.totalPrice);
    }

    const price = Number(item?.price) || 0;
    const discount = Math.min(100, Math.max(0, Number(item?.discount) || 0));
    return price * (1 - discount / 100);
  }

  getItemQuantity(item: any): number {
    const variations = Array.isArray(item?.productVariations) ? item.productVariations : [];
    if (variations.length === 0) {
      return 1;
    }

    return variations.reduce((quantity: number, variation: any) => quantity + (Number(variation?.quantity) || 0), 0);
  }

  getOrderItems(order: any): any[] {
    return Array.isArray(order?.orderItems) ? order.orderItems : [];
  }

  getCurrentOrderItemIndex(order: any): number {
    const items = this.getOrderItems(order);
    if (items.length === 0) {
      return 0;
    }

    return (this.orderItemIndexes[String(order?.id ?? '')] ?? 0) % items.length;
  }

  getCurrentOrderItem(order: any): any | null {
    return this.getOrderItems(order)[this.getCurrentOrderItemIndex(order)] ?? null;
  }

  getOrderItemPosition(order: any): string {
    return this.languageService.tWithParams('orders.itemPosition', {
      current: String(this.getCurrentOrderItemIndex(order) + 1),
      total: String(this.getOrderItems(order).length),
    });
  }

  showPreviousOrderItem(order: any): void {
    this.moveOrderItem(order, -1);
  }

  showNextOrderItem(order: any): void {
    this.moveOrderItem(order, 1);
  }

  private moveOrderItem(order: any, direction: number): void {
    const items = this.getOrderItems(order);
    if (items.length < 2) {
      return;
    }

    const key = String(order?.id ?? '');
    this.orderItemIndexes[key] = (this.getCurrentOrderItemIndex(order) + direction + items.length) % items.length;
  }

  getShippingAddress(order: any): string {
    const address = order?.shippingAddress;
    if (!address) {
      return '';
    }

    return [address.street, address.city, address.state, address.postalCode, address.country]
      .filter((part) => typeof part === 'string' && part.trim().length > 0)
      .join(', ');
  }

  getStatusClass(status: string | null | undefined): string {
    return (status || 'unknown').toLowerCase();
  }

  getStatusLabel(status: string | null | undefined): string {
    const key = this.getStatusClass(status);
    const translationKey = `orders.status.${key}`;
    const translated = this.languageService.t(translationKey);
    return translated === translationKey ? (status || this.languageService.t('orders.status.unknown')) : translated;
  }

  selectStatus(status: OrderStatusFilter): void {
    if (this.selectedStatus === status) {
      return;
    }

    this.selectedStatus = status;
    this.currentPage = 0;
    this.orders = [];
    this.totalPages = 0;
    this.loadOrders();
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages || page === this.currentPage) {
      return;
    }

    this.currentPage = page;
    this.orders = [];
    this.loadOrders();
  }

  cancelOrder(order: any): void {
    if (order?.status !== 'PENDING' || this.cancellingOrderId !== null) {
      return;
    }

    const confirmation = this.languageService.tWithParams('orders.cancelConfirm', { id: String(order.id) });
    if (!window.confirm(confirmation)) {
      return;
    }

    this.cancellingOrderId = order.id;
    this.cancelRequestSubscription = this.ordersService.cancelUserOrder(order.id).subscribe({
      next: () => {
        this.cancellingOrderId = null;
        this.toastService.add(this.languageService.t('orders.cancelSuccess'), 'success');
        this.loadOrders();
      },
      error: () => {
        this.cancellingOrderId = null;
        this.toastService.add(this.languageService.t('orders.cancelFailed'), 'error');
      },
    });
  }

  loadOrders(): void {
    if (!this.isAuthenticated) {
      return;
    }

    this.ordersRequestSubscription?.unsubscribe();
    this.loading = true;
    this.loadError = false;
    if (this.focusedOrderId !== null) {
      this.ordersRequestSubscription = this.ordersService.getUserOrderById(this.focusedOrderId).subscribe({
        next: (order) => {
          this.orders = order ? [order] : [];
          this.totalPages = 0;
          this.loading = false;
        },
        error: () => {
          this.orders = [];
          this.totalPages = 0;
          this.loading = false;
          this.loadError = true;
        },
      });
      return;
    }

    const status = this.selectedStatus === 'ALL' ? undefined : this.selectedStatus;
    this.ordersRequestSubscription = this.ordersService.getUserOrders(status, this.currentPage, this.pageSize).subscribe({
      next: (data) => {
        this.orders = Array.isArray(data?.content) ? data.content : [];
        this.totalPages = Math.max(0, Number(data?.totalPages) || 0);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.loadError = true;
      },
    });
  }
}
