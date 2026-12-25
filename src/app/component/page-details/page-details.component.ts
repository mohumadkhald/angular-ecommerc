import {
  Component,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CartService } from '../../service/cart.service';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../service/product.service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AddToCartModalComponent } from '../add-to-cart-modal/add-to-cart-modal.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '../../service/toast.service';
import { CartServerService } from '../../service/cart-server.service';
import { AuthService } from '../../service/auth.service';
import { ReviewService } from '../../service/review.service';
import { Review, ReviewRequest } from '../../interface/review';
import { FormsModule } from '@angular/forms';
import { Observable, Subject, catchError, map, of, takeUntil, tap } from 'rxjs';
import { StarRatingComponent } from '../star-rating/star-rating.component';
import { MatProgressSpinner } from "@angular/material/progress-spinner";

@Component({
  selector: 'app-page-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StarRatingComponent, MatProgressSpinner],
  templateUrl: './page-details.component.html',
  styleUrl: './page-details.component.css',
})
export class PageDetailsComponent implements OnInit, OnDestroy {
  @Input() id!: number;
  loading: boolean = true;
  productItem: any = null;
  recommendedProducts$!: Observable<any[]>;

  quantity = 1;

  selectedImage!: string;
  mainImageIndex = 0;

  startIndex = 0;
  itemsPerPage = 6;
  maxReached = false;
  private recommendationCount = 0;
  selectedColor = '';
  selectedSize = '';

  showNotFound = false;

  // Reviews
  reviews: Review[] = [];
  averageRating: number | null = null;
  reviewCount = 0;
  newReviewRating = 0;
  newReviewComment = '';
  reviewSubmitted = false;

  @ViewChild('lens') lensRef!: ElementRef;
  @ViewChild('mainImage') imageRef!: ElementRef;

  isHovering = false;
  isMobile = false;
  lensPosition = '0% 0%';
  zoomLevel = 2.5; // 250%

  private destroy$ = new Subject<void>();
  private productRequest$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    private modalService: NgbModal,
    private router: Router,
    private toastService: ToastService,
    private cartServerService: CartServerService,
    public authService: AuthService,
    private reviewService: ReviewService
  ) {}

  /* -------------------- INIT -------------------- */

  ngOnInit(): void {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ id }) => this.loadProduct(+id));
    this.isMobile = window.innerWidth <= 768;
  }

  ngOnDestroy(): void {
    this.productRequest$.next();
    this.productRequest$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  /* -------------------- PRODUCT -------------------- */

  private loadProduct(id: number): void {
    this.id = id;
    this.loading = true;
    this.showNotFound = false;
    this.productItem = null;
    this.quantity = 1;
    this.selectedColor = '';
    this.selectedSize = '';
    this.mobileZoom = false;
    this.productRequest$.next();

    if (!Number.isInteger(id) || id < 1) {
      this.loading = false;
      this.showNotFound = true;
      return;
    }

    this.productService
      .getProductById(id)
      .pipe(takeUntil(this.productRequest$), takeUntil(this.destroy$))
      .subscribe({
        next: (product) => {
          if (!product) {
            this.loading = false;
            this.showNotFound = true;
            return;
          }
          this.productItem = {
            ...product,
            imageUrls: Array.isArray(product?.imageUrls) ? product.imageUrls.filter(Boolean) : [],
            productVariations: Array.isArray(product?.productVariations) ? product.productVariations : [],
            subCategory: product?.subCategory ?? null,
          };
          this.showNotFound = false;

          this.initMainImage();
          this.startIndex = 0;
          this.loadRecommendations();
          this.loadReviews();
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.productItem = null;
          if (err?.status === 404) this.showNotFound = true;
          else this.router.navigate(['/notfound']);
        },
      });
  }

  private initMainImage(): void {
    const images = this.productItem?.imageUrls ?? [];
    const savedIndex = Number(sessionStorage.getItem(`mainImageIndex-${this.id}`));
    this.mainImageIndex = Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < images.length
      ? savedIndex
      : images.length ? 0 : -1;
    this.selectedImage = images[this.mainImageIndex] ?? '';
  }

  /* -------------------- RECOMMENDATIONS -------------------- */

  private loadRecommendations(): void {
    const subCategoryId = this.productItem?.subCategory?.id;
    if (!subCategoryId) {
      this.recommendationCount = 0;
      this.recommendedProducts$ = of([]);
      this.updateMaxReached();
      return;
    }

    this.recommendedProducts$ = this.productService
      .getRecommendationsProducts(subCategoryId)
      .pipe(
        catchError(() => of([])),
        map((items) => Array.isArray(items) ? items : []),
        tap((items) => {
          this.recommendationCount = items.length;
          this.updateMaxReached();
        })
      );
  }

  scrollLeft(): void {
    this.startIndex = Math.max(0, this.startIndex - this.itemsPerPage);
    this.updateMaxReached();
  }

  scrollRight(): void {
    this.startIndex = Math.min(
      this.startIndex + this.itemsPerPage,
      Math.floor(Math.max(0, this.recommendationCount - 1) / this.itemsPerPage) * this.itemsPerPage
    );
    this.updateMaxReached();
  }

  private updateMaxReached(): void {
    this.maxReached = this.startIndex + this.itemsPerPage >= this.recommendationCount;
  }

  goToAllProducts(): void {
    const subCategory = this.productItem?.subCategory;
    if (!subCategory?.categoryName || !subCategory?.name) return;
    this.router.navigate([
      '/categories',
      subCategory.categoryName,
      subCategory.name,
    ]);
  }

  /* -------------------- CART -------------------- */

  open(product: any): void {
    const modalRef = this.modalService.open(AddToCartModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.product = product;

    modalRef.result
      .then((res) => {
        if (res === 'added') {
          this.toastService.add(`Product ${product.productTitle} added to cart`, 'success');
        }
      })
      .catch(() => {});
  }

  openSimple(product: any): void {
    this.addProductToCart(product, false);
  }

  buyNow(product: any): void {
    this.addProductToCart(product, true);
  }

  private addProductToCart(product: any, goToCart: boolean): void {
    if (!product || !this.validateQuantity()) return;

    const payload = {
      productId: product.productId,
      title: product.productTitle,
      imageUrl: this.selectedImage || product.imageUrls?.[0] || '',
      quantity: this.quantity,
      price: product.price,
      color: this.selectedColor || 'no_color',
      size: this.selectedSize || 'NO_SIZE',
      discount: product.discountPercent,
      discountedPrice: product.discountPercent > 0 && product.discountPrice != null
        ? product.discountPrice
        : product.price,
    };

    const onAdded = () => {
      this.toastService.add(`Product ${product.productTitle} added to cart`, 'success');
      if (goToCart) this.router.navigate(['/cart']);
    };

    if (this.authService.isLoggedIn()) {
      this.cartServerService.addToCart(payload).subscribe({
        next: onAdded,
        error: () => {
          this.toastService.add('Failed to add to cart', 'error');
        },
      });
    } else {
      this.cartService.addToCart(payload);
      onAdded();
    }
  }

  validateQuantity(): boolean {
    return Number.isInteger(Number(this.quantity)) && this.quantity > 0 && this.quantity <= this.maxQuantity;
  }

  get maxQuantity(): number {
    const variations = Array.isArray(this.productItem?.productVariations)
      ? this.productItem.productVariations
      : [];

    if (this.hasSelectableVariations) {
      const variation = this.selectedColor || this.selectedSize
        ? variations.find((item: any) =>
          (item.color || 'no_color') === (this.selectedColor || 'no_color') &&
          (item.size || 'NO_SIZE') === (this.selectedSize || 'NO_SIZE'))
        : undefined;
      return Number(variation?.quantity) || 0;
    }

    const variation = variations.find((item: any) => item.color === 'no_color');
    return Number(this.productItem?.allQuantity ?? variation?.quantity ?? 0) || 0;
  }

  get hasSelectableVariations(): boolean {
    const variations = Array.isArray(this.productItem?.productVariations)
      ? this.productItem.productVariations
      : [];
    return variations.some((variation: any) => {
      const color = String(variation.color ?? '').toLowerCase();
      const size = String(variation.size ?? '').toLowerCase();
      return (color && color !== 'no_color') || (size && size !== 'no_size');
    });
  }

  /* -------------------- IMAGES -------------------- */

  hoverImage(image: string, index: number): void {
    this.selectedImage = image;
    this.mainImageIndex = index;
    sessionStorage.setItem(`mainImageIndex-${this.id}`, index.toString());
  }

  mouseMove(event: MouseEvent): void {
    if (!this.lensRef) return;

    const lens = this.lensRef.nativeElement;
    const img = event.target as HTMLElement;
    const rect = img.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    lens.style.left = `${x - lens.offsetWidth / 2}px`;
    lens.style.top = `${y - lens.offsetHeight / 2}px`;

    const bgX = (x / rect.width) * 100;
    const bgY = (y / rect.height) * 100;

    this.lensPosition = `${bgX}% ${bgY}%`;
  }

  /* -------------------- NAV -------------------- */

redirectToDetails(item: any): void {
  if (!item?.productId || !item?.subCategory?.categoryName || !item?.subCategory?.name) return;
  this.router.navigate([
    '/categories',
    item.subCategory.categoryName,
    item.subCategory.name,
    'products',
    item.productId,
  ]);
}

  toggleLens(state: boolean) {
    if (!this.isMobile) {
      this.isHovering = state;
    }
  }

  onMouseMove(event: MouseEvent) {
    if (!this.lensRef || !this.imageRef) return;

    const lens = this.lensRef.nativeElement;
    const img = this.imageRef.nativeElement;
    const rect = img.getBoundingClientRect();

    const lensRadius = lens.offsetWidth / 2;

    // 🔴 RAW cursor (for background)
    let rawX = event.clientX - rect.left;
    let rawY = event.clientY - rect.top;

    // 🟢 CLAMPED cursor (for lens movement)
    let x = Math.max(lensRadius, Math.min(rawX, rect.width - lensRadius));
    let y = Math.max(lensRadius, Math.min(rawY, rect.height - lensRadius));

    // Move lens
    lens.style.left = `${x - lensRadius}px`;
    lens.style.top = `${y - lensRadius}px`;

    // 🔥 Background uses RAW values
    const bgX = Math.max(0, Math.min(100, (rawX / rect.width) * 100));
    const bgY = Math.max(0, Math.min(100, (rawY / rect.height) * 100));

    this.lensPosition = `${bgX}% ${bgY}%`;
  }

  mobileZoom = false;

  toggleMobileZoom() {
    if (this.isMobile) {
      this.mobileZoom = !this.mobileZoom;
    }
  }
  getSize(size: string, color: string) {
    this.selectedSize = size;
    this.selectedColor = color;
    this.validateQuantity();
  }

  /* -------------------- REVIEWS -------------------- */

  loadReviews() {
    this.reviews = [];
    this.reviewCount = 0;
    this.averageRating = null;
    this.reviewSubmitted = false;
    this.reviewService.getReviewsByProduct(this.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response) => {
        this.reviews = response?.content ?? [];
        this.reviewCount = response?.totalElements ?? this.reviews.length;
      },
      error: () => {
        this.reviews = [];
      },
    });
    this.reviewService.getAverageRating(this.id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (rating) => {
        this.averageRating = rating;
      },
      error: () => {
        this.averageRating = null;
      },
    });
  }

  submitReview() {
    if (this.newReviewRating < 1 || this.newReviewRating > 5) {
      this.toastService.add('Please select a rating', 'error');
      return;
    }

    const request: ReviewRequest = {
      rating: this.newReviewRating,
      comment: this.newReviewComment || undefined,
    };

    this.reviewService.createReview(this.id, request).subscribe({
      next: () => {
        this.reviewSubmitted = true;
        this.newReviewRating = 0;
        this.newReviewComment = '';
        this.toastService.add('Review submitted successfully!', 'success');
        this.loadReviews();
      },
      error: () => {
        this.toastService.add('Failed to submit review', 'error');
      },
    });
  }
}
