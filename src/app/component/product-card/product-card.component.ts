import { CommonModule, NgClass, NgIf } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';
import { NgbRatingModule } from '@ng-bootstrap/ng-bootstrap';
import { CartService } from '../../service/cart.service';

import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { CapitalizePipe } from '../../pipe/capitalize.pipe';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { WishlistService } from '../../service/wishlist.service';
import { LanguageService } from '../../service/language.service';
import { AddToCartModalComponent } from '../add-to-cart-modal/add-to-cart-modal.component';
@Component({
  selector: 'app-product-card',
  standalone: true,
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css',
  imports: [
    CommonModule,
    NgClass,
    NgIf,
    NgbRatingModule,
    CapitalizePipe,
    MatButtonModule,
     MatIconModule
  ],
})
export class ProductCardComponent implements OnInit {
  @Input() product: any;
  @Output() sendToParent = new EventEmitter<number>();
  cartItems: { product: any }[] = [];
  isInWishlist: boolean = false;

  constructor(
    private router: Router,
    private cartService: CartService,
    private modalService: MatDialog,
    public toastService: ToastService,
    private authService: AuthService,
    private wishlistService: WishlistService,
    public readonly languageService: LanguageService,
  ) {}

  ngOnInit(): void {
    this.cartItems = this.cartService.getCart();
    this.checkWishlistStatus();
  }

  get isInStock(): boolean {
    return ProductCardComponent.hasAvailableStock(this.product);
  }

  static hasAvailableStock(product: any): boolean {
    if (!product) {
      return false;
    }

    const variations = product.productVariations ?? product.productVariation;
    if (Array.isArray(variations) && variations.length > 0) {
      return variations.some((variation: any) => Number(variation.quantity) > 0);
    }
    if (typeof product.inStock === 'boolean') {
      return product.inStock;
    }
    return Number(product.allQuantity) > 0;
  }

  checkWishlistStatus(): void {
    if (this.authService.isLoggedIn() && this.product?.productId) {
      this.wishlistService.isInWishlist(this.product.productId).subscribe({
        next: (isInWishlist) => {
          this.isInWishlist = isInWishlist;
        },
        error: () => {
          this.isInWishlist = false;
        }
      });
    }
  }

  toggleWishlist(event: Event): void {
    event.stopPropagation();
    if (!this.authService.isLoggedIn()) {
      this.toastService.add('Please login to add items to wishlist', 'warning');
      return;
    }

    if (this.isInWishlist) {
      this.wishlistService.removeFromWishlist(this.product.productId).subscribe({
        next: () => {
          this.isInWishlist = false;
          this.toastService.add('Removed from wishlist', 'warning');
        },
        error: () => {
          this.toastService.add('Failed to remove from wishlist', 'error');
        }
      });
    } else {
      this.wishlistService.addToWishlist(this.product.productId).subscribe({
        next: () => {
          this.isInWishlist = true;
          this.toastService.add('Added to wishlist', 'success');
        },
        error: () => {
          this.toastService.add('Failed to add to wishlist', 'error');
        }
      });
    }
  }

  addToCart(product: any): void {
    this.cartService.addToCart(this.product);
  }

  redirectToDetails(id: number) {
    // console.log('Navigating to product details for ID:', this.product);
    this.router.navigate([
      `categories/${this.product.subCategory.categoryName}/${this.product.subCategory.name}/products/${id}`,
    ]);
  }

  open(product: any) {
    const modalRef = this.modalService.open(AddToCartModalComponent, {
      width: 'min(calc(100vw - 12px), 760px)',
      maxWidth: 'calc(100vw - 12px)',
      maxHeight: '90vh',
      panelClass: ['dialog-centered', 'add-to-cart-dialog-panel'],
      backdropClass: ['cdk-overlay-dark-backdrop', 'add-to-cart-dialog-backdrop'],
      enterAnimationDuration: '360ms',
      exitAnimationDuration: '360ms',
      disableClose: true, // Prevent closing when clicking outside
    });
    modalRef.componentInstance.product = product;
    modalRef.afterClosed().subscribe((result) => {
      if (result === 'added') {
        // console.log('Product added to cart:', product);
        this.toastService.add(
          'Product ' +
            product.productTitle.toUpperCase() +
            ' added Successfully to Cart',
          'success'
        );
      } else if (result === 'error') {
        this.toastService.add('Failed to add to cart', 'error');
      }
    });
  }

  // open2(product: any) {
  //   const modalRef = this.modalService.open(AddToCartModalComponent, {
  //     size: 'lg',
  //     centered: true,
  //   });
  //   modalRef.componentInstance.product = product;
  //   modalRef.componentInstance.haveSpec = false;
  //   modalRef.result.then(
  //     (result) => {
  //       if (result === 'added') {
  //         this.toastService.add('Product added successfully to Cart');
  //       }
  //     },
  //     (reason) => {}
  //   );
  // }


  // Method to get the count of in-stock and out-of-stock products
  static getStockCounts(products: any[]): {
    inStockCount: number;
    outOfStockCount: number;
  } {
    let inStockCount = 0;
    let outOfStockCount = 0;
    products.forEach((product) => {
      if (ProductCardComponent.hasAvailableStock(product)) {
        inStockCount++;
      } else {
        outOfStockCount++;
      }
    });

    return { inStockCount, outOfStockCount };
  }

  auth(): boolean {
    return this.authService.isLoggedIn();
  }
}
