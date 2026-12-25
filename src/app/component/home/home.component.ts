import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { Product } from '../../interface/product';
import { CategoryService } from '../../service/category.service';
import { ActiveCoupon, HomeApiService } from '../../service/home-api.service';
import { LanguageService } from '../../service/language.service';
import { ProductService } from '../../service/product.service';
import { ToastService } from '../../service/toast.service';
import { ProductCardComponent } from '../product-card/product-card.component';

interface StoreCategory {
  categoryTitle: string;
  img?: string | null;
  description?: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {
  categories: StoreCategory[] = [];
  featuredProducts: Product[] = [];
  heroProducts: Product[] = [];
  dealProducts: Product[] = [];
  bestSellers: Product[] = [];
  highestRated: Product[] = [];
  newArrivals: Product[] = [];
  activeCoupons: ActiveCoupon[] = [];
  activeCouponIndex = 0;
  activeDealIndex = 0;
  heroProduct: Product | null = null;
  loadingProducts = true;
  productsError = false;
  private couponSliderHovered = false;
  private couponSliderFocused = false;
  private limitedOfferHovered = false;
  private limitedOfferFocused = false;
  private homepageApiDeals: Product[] = [];
  private latestProductDeals: Product[] = [];

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly productService: ProductService,
    private readonly categoryService: CategoryService,
    private readonly homeApiService: HomeApiService,
    public readonly languageService: LanguageService,
    private readonly toastService: ToastService,
  ) {}

  ngOnInit(): void {
    interval(5000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.showNextCoupon();
        this.showNextLimitedOffer();
      });

    interval(60_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.loadProducts();
        this.loadHomePageData();
      });

    this.loadCategories();
    this.loadProducts();
    this.loadHomePageData();
  }

  showCoupon(index: number): void {
    if (index >= 0 && index < this.activeCoupons.length) {
      this.activeCouponIndex = index;
    }
  }

  copyCouponCode(code: string): void {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard?.writeText) {
      this.toastService.add(this.languageService.t('home.copyCouponFailed'), 'error');
      return;
    }

    clipboard.writeText(code).then(
      () => this.toastService.add(this.languageService.t('home.couponCopied'), 'success'),
      () => this.toastService.add(this.languageService.t('home.copyCouponFailed'), 'error'),
    );
  }

  showPreviousCoupon(): void {
    if (this.activeCoupons.length > 1) {
      this.activeCouponIndex = (this.activeCouponIndex - 1 + this.activeCoupons.length) % this.activeCoupons.length;
    }
  }

  showNextCoupon(): void {
    if (this.activeCoupons.length > 1 && !this.couponSliderHovered && !this.couponSliderFocused) {
      this.activeCouponIndex = (this.activeCouponIndex + 1) % this.activeCoupons.length;
    }
  }

  showNextLimitedOffer(): void {
    if (this.heroProducts.length > 1 && !this.limitedOfferHovered && !this.limitedOfferFocused) {
      this.activeDealIndex = (this.activeDealIndex + 1) % this.heroProducts.length;
      this.heroProduct = this.heroProducts[this.activeDealIndex];
    }
  }

  pauseLimitedOfferRotation(): void {
    this.limitedOfferHovered = true;
  }

  resumeLimitedOfferRotation(): void {
    this.limitedOfferHovered = false;
  }

  pauseLimitedOfferRotationOnFocus(): void {
    this.limitedOfferFocused = true;
  }

  resumeLimitedOfferRotationOnFocus(event: FocusEvent): void {
    if (event.currentTarget instanceof HTMLElement && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
      this.limitedOfferFocused = false;
    }
  }

  pauseCouponSliderOnHover(): void {
    this.couponSliderHovered = true;
  }

  resumeCouponSliderOnHover(): void {
    this.couponSliderHovered = false;
  }

  pauseCouponSliderOnFocus(): void {
    this.couponSliderFocused = true;
  }

  resumeCouponSliderOnFocus(event: FocusEvent): void {
    if (event.currentTarget instanceof HTMLElement && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
      this.couponSliderFocused = false;
    }
  }

  private loadHomePageData(): void {
    this.homeApiService
      .getHomePageData()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.homepageApiDeals = this.getDisplayableProducts(data.bestDeals);
          this.dealProducts = this.mergeDeals(this.homepageApiDeals, this.latestProductDeals);
          this.heroProducts = this.getDisplayableProducts(data.featuredProducts).filter((product) => this.isInStock(product));
          this.bestSellers = this.getDisplayableProducts(data.bestSellers).slice(0, 8);
          this.highestRated = this.getDisplayableProducts(data.highestRated).slice(0, 8);
          this.newArrivals = this.getDisplayableProducts(data.recentlyAdded).slice(0, 8);
          this.activeCoupons = Array.isArray(data.activeCoupons) ? data.activeCoupons : [];
          this.activeCouponIndex = 0;
          this.activeDealIndex = 0;
          this.heroProduct = this.heroProducts[0] ?? null;
        },
        error: () => {
          this.homepageApiDeals = [];
          this.dealProducts = this.mergeDeals(this.homepageApiDeals, this.latestProductDeals);
        },
      });
  }

  private loadCategories(): void {
    this.categoryService
      .getAllCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories = Array.isArray(categories) ? categories : [];
        },
        error: () => {
          this.categories = [];
        },
      });
  }

  private loadProducts(): void {
    this.productService
      .getAllProducts(0, 40, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (products) => {
          const availableProducts = this.getDisplayableProducts(products);
          const shuffledProducts = this.shuffle(availableProducts);

          this.featuredProducts = shuffledProducts.slice(0, 12);
          const discountedProducts = this.shuffle(
            shuffledProducts.filter((product) => product.discountPercent > 0),
          );
          this.latestProductDeals = discountedProducts;
          this.dealProducts = this.mergeDeals(this.homepageApiDeals, this.latestProductDeals);
          this.productsError = false;
          this.loadingProducts = false;
        },
        error: () => {
          this.productsError = this.featuredProducts.length === 0;
          this.loadingProducts = false;
        },
      });
  }

  private getDisplayableProducts(products: Product[] | undefined): Product[] {
    return Array.isArray(products)
      ? products
          .map((product) => ({
            ...product,
            productVariations: product.productVariations ?? product.productVariation ?? [],
          }))
          .filter((product) => this.canDisplayProduct(product))
      : [];
  }

  private canDisplayProduct(product: Product): boolean {
    return Boolean(
      product?.productId &&
        product.subCategory?.categoryName &&
        product.subCategory?.name &&
        Array.isArray(product.imageUrls) &&
        product.imageUrls.length > 0 &&
        Array.isArray(product.productVariations) &&
        product.productVariations.length > 0,
    );
  }

  private isInStock(product: Product): boolean {
    const variations = product.productVariations ?? product.productVariation;
    if (Array.isArray(variations) && variations.length > 0) {
      return variations.some((variation) => Number(variation.quantity) > 0);
    }
    if (typeof product.inStock === 'boolean') {
      return product.inStock;
    }
    return Number(product.allQuantity) > 0;
  }

  private mergeDeals(preferredDeals: Product[], additionalDeals: Product[]): Product[] {
    const deals = [...preferredDeals, ...additionalDeals].filter((product) => product.discountPercent > 0);
    return deals
      .filter((product, index) => deals.findIndex((candidate) => candidate.productId === product.productId) === index)
      .slice(0, 8);
  }

  private shuffle<T>(items: T[]): T[] {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
    }
    return shuffled;
  }
}