import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Component, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '../../service/toast.service';
import { ConfigService } from '../../service/config.service';
import { AuthService } from '../../service/auth.service';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-remove-not-found-item-stock-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './remove-not-found-item-stock-modal.component.html',
  styleUrl: './remove-not-found-item-stock-modal.component.css',
})
export class RemoveNotFoundItemStockModalComponent {
  @Input() productIssues: any[] = [];
  @Input() cartItemsWithIssues: any[] = [];
  @Input() paymentInfo!: any;
  @Input() address!: any;
  @Input() couponCode: string | null = null;
  @Input() numItems = 0;
  isSubmitting = false;
  baseUrl: any;

  constructor(
    public activeModal: NgbActiveModal,
    private http: HttpClient,
    private toastService: ToastService,
    private configService: ConfigService,
    private authService: AuthService,
    public languageService: LanguageService,
  ) {
    this.baseUrl = configService.getApiUri();
  }

  getProductForIssue(issue: any): any | null {
    const items = this.cartItemsWithIssues ?? [];
    if (issue.productId !== undefined && issue.productId !== null) {
      const productId = Number(issue.productId);
      const size = String(issue.size ?? '').toLowerCase();
      const color = String(issue.color ?? '').toLowerCase();
      return items.find(item =>
        Number(item.ProductId ?? item.productId) === productId
        && (!size || String(item.size ?? '').toLowerCase() === size)
        && (!color || String(item.color ?? '').toLowerCase() === color)
      ) ?? null;
    }

    return items.find(item => item.productTitle === issue.title) ?? null;
  }

  get canOrderWithAvailableStock(): boolean {
    return this.numItems > (this.cartItemsWithIssues?.length ?? 0)
      || (this.productIssues ?? []).some(issue => Number(issue.availableQuantity) > 0);
  }

  get canOrderWithoutUnavailableItems(): boolean {
    return this.numItems > (this.cartItemsWithIssues?.length ?? 0);
  }

  isOutOfStock(issue: any): boolean {
    return Number(issue.availableQuantity) <= 0;
  }

  close() {
    if (!this.isSubmitting) {
      this.activeModal.close();
    }
  }

  removeItems() {
    this.submitOrder('removeNotFoundStock', 'orderWithoutUnavailableSuccess');
  }

  takeAvailable() {
    this.submitOrder('take', 'orderAvailableStockSuccess');
  }

  private submitOrder(parameter: 'removeNotFoundStock' | 'take', successMessage: string): void {
    if (this.isSubmitting) {
      return;
    }

    const order = {
      paymentInfo: this.paymentInfo,
      address: this.address,
      couponCode: this.couponCode,
    };
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    });
    const params = new HttpParams().set(parameter, 'true');
    this.isSubmitting = true;

    this.http
      .post(`${this.baseUrl}/orders`, order, { headers, params })
      .subscribe({
        next: () => {
          this.toastService.add(this.languageService.t(`cartStock.${successMessage}`), 'success');
          this.activeModal.close(true);
        },
        error: (error) => {
          this.isSubmitting = false;
          this.toastService.add(
            error?.error?.message || this.languageService.t('cartStock.orderFailed'),
            'error',
          );
        },
      });
  }
}
