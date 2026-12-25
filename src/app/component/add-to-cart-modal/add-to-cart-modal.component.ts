import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../service/auth.service';
import { CartServerService } from '../../service/cart-server.service';
import { CartService } from '../../service/cart.service';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-add-to-cart-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './add-to-cart-modal.component.html',
  styleUrl: './add-to-cart-modal.component.css',
})
export class AddToCartModalComponent {
  @Input() product: any;

  isClosing = false;
  selectedSize = '';
  selectedColor = '';
  quantity = 1;
  submitted = false;

  availableColors: string[] = [];
  sizes: string[] = [];
  colors: string[] = [];
  maxQuantity = 0;
  availableSizes: string[] = [];

  constructor(
    private dialogRef: MatDialogRef<AddToCartModalComponent>,
    private cartService: CartService,
    private authService: AuthService,
    private cartServerService: CartServerService,
    public readonly languageService: LanguageService
  ) {}

  optionLabel(value: string, type: 'size' | 'color'): string {
    const normalized = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    const translationKey = `addToCartModal.${type}Options.${normalized}`;

    if (this.languageService.isRTL) {
      const translated = this.languageService.t(translationKey);
      if (translated !== translationKey) {
        return translated;
      }
    }

    return String(value ?? '')
      .replace(/[_-]+/g, ' ')
      .toLowerCase()
      .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  }

  private get productVariations(): any[] {
    const variations = this.product?.productVariations ?? this.product?.productVariation;
    return Array.isArray(variations) ? variations : [];
  }

  get isSimpleProduct(): boolean {
    if (this.productVariations.length !== 1) {
      return false;
    }

    const variation = this.productVariations[0];
    return String(variation.color).toLowerCase() === 'no_color'
      && String(variation.size).toLowerCase() === 'no_size';
  }

  ngOnInit(): void {
    if (this.isSimpleProduct) {
      const variation = this.productVariations[0];
      this.selectedColor = variation.color;
      this.selectedSize = variation.size;
      this.maxQuantity = Math.max(0, Number(variation.quantity) || 0);
      return;
    }

    this.availableSizes = [
      ...Array.from(
        new Set(
          this.productVariations
            .filter((v: any) => v.quantity > 0)
            .map((v: any) => v.size as string)
        )
      ),
    ] as string[];
  }

  onSizeChange(selectedSize: string): void {
    this.selectedSize = selectedSize;

    // Filter colors based on selected size and stock
    this.availableColors = this.productVariations
      .filter(
        (v: { size: string; quantity: number }) =>
          v.size === selectedSize && v.quantity > 0
      )
      .map((v: { color: any }) => v.color);

    // Reset color and quantity
    this.selectedColor = '';
    this.maxQuantity = 0;
    this.quantity = 1;
  }

  onColorChange(): void {
    const variation = this.productVariations.find(
      (v: { color: string; size: string }) =>
        v.color === this.selectedColor && v.size === this.selectedSize
    );

    this.maxQuantity = variation ? variation.quantity : 0;
    this.quantity = this.maxQuantity > 0 ? Math.min(this.quantity, this.maxQuantity) : 1;
  }

  validateQuantity(): boolean {
    return Number.isInteger(this.quantity) && this.quantity >= 1 && this.quantity <= this.maxQuantity;
  }

  auth(): boolean {
    return this.authService.isLoggedIn();
  }

  close(x: string) {
    if (this.isClosing) {
      return;
    }

    this.isClosing = true;
    window.setTimeout(() => this.dialogRef.close(x), 280);
  }

  addToCart() {
    this.submitted = true;

    if (
      (!this.isSimpleProduct && (!this.selectedSize || !this.selectedColor)) ||
      this.quantity <= 0 ||
      !this.validateQuantity()
    ) {
      return; // Validation failed
    }

    const productToAdd = {
      productId: this.product.productId,
      title: this.product.productTitle,
      imageUrl: this.product.imageUrls?.[0],
      size: this.selectedSize,
      color: this.selectedColor,
      quantity: this.quantity,
      price: this.product.price,
      discount: this.product.discountPercent,
      discountedPrice: this.product.discountPrice,
    };

    if (!this.auth()) {
      this.cartService.addToCart(productToAdd);
      this.close('added');
    } else {
      console.log('Adding to cart server-side', this.product);
      console.log('Adding to server cart: ', productToAdd);
      this.cartServerService.addToCart(productToAdd).subscribe({
        next: () => {
          this.close('added');
        },
        error: () => {
          this.close('error');
        },
      });
    }
  }
}
