import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { OrdersService } from '../../dashboard-service/orders.service';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { ShowOrderComponent } from '../show-order/show-order.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { Subscription } from 'rxjs';

type OrderStatusFilter = 'ALL' | 'PENDING' | 'SHIPPED' | 'DELIVERED' | 'CANCELED';
type OrderDateRangeFilter = 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'LAST_MONTH';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [SidebarComponent, CommonModule],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.css',
})
export class OrdersComponent implements OnInit, OnDestroy {
  orders: any[] = [];
  isLoading = false;
  hasError = false;
  readonly updatingOrderIds = new Set<number>();
  activeStatus: OrderStatusFilter = 'ALL';
  activeDateRange: OrderDateRangeFilter = 'ALL';
  currentPage = 0;
  totalPages = 0;
  totalElements = 0;
  searchTerm = '';
  isExporting = false;
  isPreparingPrint = false;
  printingOrders: any[] | null = null;
  printGeneratedAt: Date | null = null;
  readonly pageSize = 20;
  readonly statusOptions: Array<{ value: OrderStatusFilter; label: string }> = [
    { value: 'ALL', label: 'adminOrders.all' },
    { value: 'PENDING', label: 'adminOrders.pending' },
    { value: 'SHIPPED', label: 'adminOrders.shipped' },
    { value: 'DELIVERED', label: 'adminOrders.completed' },
    { value: 'CANCELED', label: 'adminOrders.cancelled' },
  ];
  readonly dateRangeOptions: Array<{ value: OrderDateRangeFilter; label: string }> = [
    { value: 'ALL', label: 'adminOrders.dateRanges.all' },
    { value: 'TODAY', label: 'adminOrders.dateRanges.today' },
    { value: 'THIS_WEEK', label: 'adminOrders.dateRanges.thisWeek' },
    { value: 'THIS_MONTH', label: 'adminOrders.dateRanges.thisMonth' },
    { value: 'LAST_MONTH', label: 'adminOrders.dateRanges.lastMonth' },
  ];
  private routeSubscription?: Subscription;
  private searchDebounce?: ReturnType<typeof setTimeout>;

  constructor(
    private orderService: OrdersService,
    private modalService: NgbModal,
    public toastService: ToastService,
    public languageService: LanguageService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.routeSubscription = this.route.queryParamMap.subscribe((params) => {
      const requestedStatus = params.get('status');
      const allowedStatuses: OrderStatusFilter[] = ['PENDING', 'SHIPPED', 'DELIVERED', 'CANCELED'];
      this.activeStatus = allowedStatuses.includes(requestedStatus as OrderStatusFilter)
        ? requestedStatus as OrderStatusFilter
        : 'ALL';
      const requestedDateRange = params.get('period');
      const allowedDateRanges: OrderDateRangeFilter[] = ['TODAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH'];
      this.activeDateRange = allowedDateRanges.includes(requestedDateRange as OrderDateRangeFilter)
        ? requestedDateRange as OrderDateRangeFilter
        : 'ALL';
      const requestedPage = Number(params.get('page'));
      this.currentPage = Number.isInteger(requestedPage) && requestedPage >= 0 ? requestedPage : 0;
      this.searchTerm = params.get('search') || '';
      this.loadOrders();
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
    if (this.searchDebounce) {
      clearTimeout(this.searchDebounce);
    }
  }

  loadOrders(): void {
    this.isLoading = true;
    this.hasError = false;
    const status = this.activeStatus === 'ALL' ? undefined : this.activeStatus;
    const dateRange = this.getDateRangeBounds();
    this.orderService.getAllOrders(status, this.currentPage, this.pageSize, this.searchTerm, dateRange.from, dateRange.to).subscribe({
      next: (data: { content?: any[]; totalPages?: number; totalElements?: number; number?: number } | any[]) => {
        this.orders = Array.isArray(data) ? data : data.content || [];
        this.totalPages = Array.isArray(data) ? 1 : data.totalPages || 0;
        this.totalElements = Array.isArray(data) ? this.orders.length : data.totalElements || 0;
        if (!Array.isArray(data)) {
          this.currentPage = data.number ?? this.currentPage;
        }
        this.hasError = false;
        this.isLoading = false;
      },
      error: () => {
        this.hasError = true;
        this.isLoading = false;
      },
    });
  }

  setStatusFilter(status: OrderStatusFilter): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: status === 'ALL' ? null : status, page: null },
      queryParamsHandling: 'merge',
    });
  }

  setDateRangeFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as OrderDateRangeFilter;
    this.activeDateRange = this.dateRangeOptions.some((option) => option.value === value) ? value : 'ALL';
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { period: this.activeDateRange === 'ALL' ? null : this.activeDateRange, page: null },
      queryParamsHandling: 'merge',
    });
  }

  get activeDateRangeLabel(): string {
    const option = this.dateRangeOptions.find((item) => item.value === this.activeDateRange);
    const label = this.languageService.t(option?.label || 'adminOrders.dateRanges.all');
    const dateRange = this.getDateRangeBounds();
    return dateRange.from && dateRange.to ? `${label} (${dateRange.from} — ${dateRange.to})` : label;
  }

  get activeStatusLabel(): string {
    const option = this.statusOptions.find((item) => item.value === this.activeStatus);
    return this.languageService.t(option?.label || 'adminOrders.all');
  }

  get displayOrders(): any[] {
    return this.printingOrders ?? this.orders;
  }

  exportOrdersToExcel(): void {
    if (this.isLoading || this.isExporting || this.totalElements === 0) {
      return;
    }

    this.isExporting = true;
    const status = this.activeStatus === 'ALL' ? undefined : this.activeStatus;
    const dateRange = this.getDateRangeBounds();
    this.orderService.getAllOrdersForExport(status, this.searchTerm, dateRange.from, dateRange.to).subscribe({
      next: (orders) => {
        this.downloadOrdersCsv(orders);
        this.isExporting = false;
        this.toastService.add(this.languageService.t('adminOrders.exportSuccess'), 'success');
      },
      error: () => {
        this.isExporting = false;
        this.toastService.add(this.languageService.t('adminOrders.exportFailed'), 'error');
      },
    });
  }

  printOrdersReport(): void {
    if (this.isLoading || this.isPreparingPrint || this.totalElements === 0) {
      return;
    }

    this.isPreparingPrint = true;
    const status = this.activeStatus === 'ALL' ? undefined : this.activeStatus;
    const dateRange = this.getDateRangeBounds();
    this.orderService.getAllOrdersForExport(status, this.searchTerm, dateRange.from, dateRange.to).subscribe({
      next: (orders) => {
        this.printingOrders = orders;
        this.printGeneratedAt = new Date();
        this.isPreparingPrint = false;
        document.body.classList.add('orders-print-mode');
        setTimeout(() => {
          window.print();
          document.body.classList.remove('orders-print-mode');
          this.printingOrders = null;
          this.printGeneratedAt = null;
        });
      },
      error: () => {
        this.isPreparingPrint = false;
        this.toastService.add(this.languageService.t('adminOrders.printFailed'), 'error');
      },
    });
  }

  private getDateRangeBounds(): { from?: string; to?: string } {
    const today = new Date();
    let from: Date | null = null;
    let to: Date | null = null;

    switch (this.activeDateRange) {
      case 'TODAY':
        from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        to = from;
        break;
      case 'THIS_WEEK':
        from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
        to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
        break;
      case 'THIS_MONTH':
        from = new Date(today.getFullYear(), today.getMonth(), 1);
        to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        break;
      case 'LAST_MONTH':
        from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        to = new Date(today.getFullYear(), today.getMonth(), 0);
        break;
    }

    return from && to ? { from: this.formatDateParam(from), to: this.formatDateParam(to) } : {};
  }

  private formatDateParam(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  private downloadOrdersCsv(orders: any[]): void {
    const labels = [
      this.languageService.t('adminOrders.orderId'),
      this.languageService.t('adminOrders.customer'),
      this.languageService.t('adminOrders.customerEmail'),
      this.languageService.t('adminOrders.orderDate'),
      this.languageService.t('adminOrders.deliveryDate'),
      this.languageService.t('adminOrders.status'),
      this.languageService.t('adminOrders.total'),
    ];
    const exportedAt = new Date().toLocaleString(this.languageService.currentLanguage === 'ar' ? 'ar-EG' : 'en-US');
    const total = orders.reduce((sum, order) => sum + (Number(order.totalPrice) || 0), 0);
    const rows: unknown[][] = [
      [this.languageService.t('adminOrders.reportTitle')],
      [this.languageService.t('adminOrders.reportPeriod'), this.activeDateRangeLabel],
      [this.languageService.t('adminOrders.reportStatus'), this.activeStatusLabel],
      ...(this.searchTerm ? [[this.languageService.t('adminOrders.reportSearch'), this.searchTerm]] : []),
      [this.languageService.t('adminOrders.reportGeneratedAt'), exportedAt],
      [this.languageService.t('adminOrders.reportCount'), orders.length],
      [],
      labels,
      ...orders.map((order) => [
        order.id,
        `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() || '—',
        order.user?.email || '—',
        this.csvDate(order.orderDate),
        this.csvDate(order.deliveryDate),
        this.statusLabel(order.status),
        Number(order.totalPrice) || 0,
      ]),
      [],
      [this.languageService.t('adminOrders.reportTotal'), '', '', '', '', '', Number(total.toFixed(2))],
    ];
    const csv = '\uFEFF' + rows.map((row) => row.map((value) => this.csvCell(value)).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-report-${this.formatDateParam(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  private csvDate(value: unknown): string {
    return value ? String(value).replace('T', ' ') : '—';
  }

  private csvCell(value: unknown): string {
    let text = value === null || value === undefined ? '' : String(value);
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }
    return `"${text.replace(/"/g, '""')}"`;
  }

  onSearchInput(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
    if (this.searchDebounce) {
      clearTimeout(this.searchDebounce);
    }
    this.searchDebounce = setTimeout(() => {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { search: this.searchTerm.trim() || null, page: null },
        queryParamsHandling: 'merge',
      });
    }, 350);
  }

  clearSearch(): void {
    this.searchTerm = '';
    if (this.searchDebounce) {
      clearTimeout(this.searchDebounce);
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: null, page: null },
      queryParamsHandling: 'merge',
    });
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages || page === this.currentPage) {
      return;
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page },
      queryParamsHandling: 'merge',
    });
  }

  statusLabel(status: string): string {
    const statusKeys: Record<string, string> = {
      PENDING: 'adminOrders.pending',
      SHIPPED: 'adminOrders.shipped',
      DELIVERED: 'adminOrders.completed',
      CANCELED: 'adminOrders.cancelled',
    };
    const key = statusKeys[status];
    return key ? this.languageService.t(key) : status;
  }

  get displayedFrom(): number {
    return this.totalElements === 0 ? 0 : this.currentPage * this.pageSize + 1;
  }

  get displayedTo(): number {
    return Math.min((this.currentPage + 1) * this.pageSize, this.totalElements);
  }

  viewOrderDetails(order: any): void {
    const modalRef = this.modalService.open(ShowOrderComponent, {
      size: 'lg',
      centered: true,
      scrollable: true,
      windowClass: 'dashboard-order-modal',
    });

    modalRef.componentInstance.order = order;
    modalRef.result.catch(() => undefined);
  }

  updateOrderStatus(order: any, status: string): void {
    if (this.updatingOrderIds.has(order.id)) {
      return;
    }
    const previousStatus = order.status;
    this.updatingOrderIds.add(order.id);
    order.status = status;
    this.orderService.updateOrder(order).subscribe({
      next: () => {
        this.updatingOrderIds.delete(order.id);
        this.toastService.add(this.languageService.t('adminOrders.statusUpdated'), 'success');
        this.loadOrders();
      },
      error: () => {
        this.updatingOrderIds.delete(order.id);
        order.status = previousStatus;
        this.toastService.add(this.languageService.t('adminOrders.statusUpdateFailed'), 'error');
      }
    });
  }

  deleteOrder(orderId: number): void {
    if (confirm(this.languageService.t('adminOrders.confirmDelete'))) {
      this.orderService.deleteOrder(orderId).subscribe({
        next: () => {
          this.orders = this.orders.filter((order) => order.id !== orderId);
          this.totalElements = Math.max(0, this.totalElements - 1);
          this.toastService.add(this.languageService.t('adminOrders.orderDeleted'), 'success');
          if (this.orders.length === 0 && this.currentPage > 0) {
            this.goToPage(this.currentPage - 1);
          }
        },
        error: () => this.toastService.add(this.languageService.t('adminOrders.deleteFailed'), 'error'),
      });
    }
  }
}
