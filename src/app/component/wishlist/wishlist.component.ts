import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WishlistService } from '../../service/wishlist.service';
import { WishlistItem } from '../../interface/wishlist';
import { ToastService } from '../../service/toast.service';
import { AuthService } from '../../service/auth.service';
import { Router, RouterLink } from '@angular/router';
import { CartServerService } from '../../service/cart-server.service';
import { LanguageService } from '../../service/language.service';
import { ProductService } from '../../service/product.service';
import { MatDialog } from '@angular/material/dialog';
import { AddToCartModalComponent } from '../add-to-cart-modal/add-to-cart-modal.component';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [CommonModule, RouterLink, AddToCartModalComponent],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.css',
})
export class WishlistComponent implements OnInit {
  wishlistItems: WishlistItem[] = [];
  loading = true;
  page = 0;
  pageSize = 20;
  totalPages = 0;

  constructor(
    private wishlistService: WishlistService,
    private toastService: ToastService,
    private authService: AuthService,
    private router: Router,
    private cartServerService: CartServerService,
    private productService: ProductService,
    private dialog: MatDialog,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.loadWishlist();
  }

  loadWishlist() {
    this.loading = true;
    this.wishlistService.getWishlist(this.page, this.pageSize).subscribe({
      next: (response) => {
        this.wishlistItems = response.content;
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastService.add('Failed to load wishlist', 'error');
      },
    });
  }

  removeFromWishlist(productId: number) {
    this.wishlistService.removeFromWishlist(productId).subscribe({
      next: () => {
        this.wishlistItems = this.wishlistItems.filter((item) => item.productId !== productId);
        this.toastService.add('Removed from wishlist', 'success');
      },
      error: () => {
        this.toastService.add('Failed to remove from wishlist', 'error');
      },
    });
  }

  moveToCart(item: WishlistItem) {
    // Fetch full product details to get available colors and sizes
    this.productService.getProductById(item.productId).subscribe({
      next: (product) => {
        // Open modal to let user select color and size
        const modalRef = this.dialog.open(AddToCartModalComponent, {
          width: '600px',
          panelClass: 'dialog-centered',
          disableClose: true,
        });
        modalRef.componentInstance.product = product;
        modalRef.afterClosed().subscribe((result) => {
          if (result === 'added') {
            // Product was added to cart successfully via modal
            this.removeFromWishlist(item.productId);
            this.toastService.add('Moved to cart', 'success');
          }
        });
      },
      error: () => {
        this.toastService.add('Failed to load product details', 'error');
      },
    });
  }

  previousPage() {
    if (this.page > 0) {
      this.page--;
      this.loadWishlist();
    }
  }

  nextPage() {
    if (this.page < this.totalPages - 1) {
      this.page++;
      this.loadWishlist();
    }
  }
}
