import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { LanguageService } from '../../service/language.service';
import { ThemeService } from '../../service/theme.service';

@Component({
  selector: 'app-show-order',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './show-order.component.html',
  styleUrl: './show-order.component.css'
})
export class ShowOrderComponent {
  private currentOrder: any = {};
  orderItemsOffset = 0;

  @Input()
  set order(value: any) {
    this.currentOrder = value || {};
    this.orderItemsOffset = 0;
  }

  get order(): any {
    return this.currentOrder;
  }

  constructor(
    public activeModal: NgbActiveModal,
    public languageService: LanguageService,
    public themeService: ThemeService,
  ) {}

  close(): void {
    this.activeModal.close();
  }

  getItemTotal(item: any): number {
    const variations = Array.isArray(item?.productVariations) ? item.productVariations : [];
    return variations.reduce((sum: number, variation: any) => {
      return sum + (Number(variation?.quantity) || 0);
    }, 0);
  }

  get orderItems(): any[] {
    return Array.isArray(this.order?.orderItems) ? this.order.orderItems : [];
  }

  get visibleOrderItems(): any[] {
    return this.orderItems.slice(this.orderItemsOffset, this.orderItemsOffset + 2);
  }

  get canShowPreviousOrderItems(): boolean {
    return this.orderItemsOffset > 0;
  }

  get canShowNextOrderItems(): boolean {
    return this.orderItemsOffset + 2 < this.orderItems.length;
  }

  get orderItemsRangeStart(): number {
    return this.orderItems.length ? this.orderItemsOffset + 1 : 0;
  }

  get orderItemsRangeEnd(): number {
    return Math.min(this.orderItemsOffset + 2, this.orderItems.length);
  }

  showPreviousOrderItems(): void {
    this.orderItemsOffset = Math.max(0, this.orderItemsOffset - 2);
  }

  showNextOrderItems(): void {
    if (this.canShowNextOrderItems) {
      this.orderItemsOffset += 2;
    }
  }

  statusLabel(status?: string): string {
    const statusKeys: Record<string, string> = {
      PENDING: 'adminOrders.pending',
      SHIPPED: 'adminOrders.shipped',
      DELIVERED: 'adminOrders.completed',
      CANCELED: 'adminOrders.cancelled',
    };
    return status && statusKeys[status]
      ? this.languageService.t(statusKeys[status])
      : this.languageService.t('orderDetails.notAvailable');
  }
}
