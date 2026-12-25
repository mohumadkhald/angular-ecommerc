import { CommonModule } from '@angular/common';
import { Component, ElementRef, Input, OnInit, Output, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AddProductComponent } from '../../component/add-product/add-product.component';
import { PaginationComponent } from '../../component/pagination/pagination.component';
import { ProductsService } from '../../dashboard-service/products.service';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { DashboardComponent } from '../dashboard.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { SortOptionsComponent } from '../../component/sort-options/sort-options.component';
import { PaginatedResponse, Product } from '../../interface/product';
import { CustomRangeSliderComponent } from '../../component/custom-range-slider/custom-range-slider.component';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { ModelFilterComponent } from '../../component/model-filter/model-filter.component';
import { ProductService } from '../../service/product.service';
import { Title } from '@angular/platform-browser';
import { CategoryService } from '../../service/category.service';
import { MatDialog } from '@angular/material/dialog';
import { EditProductComponent } from '../../component/edit-product /edit-product.component';
import { map, Observable, tap } from 'rxjs';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [
    PaginationComponent,
    CommonModule,
    SidebarComponent,
    SortOptionsComponent,
    CustomRangeSliderComponent,
    MatProgressSpinner,
    FormsModule,
  ],
  templateUrl: './products.component.html',
  styleUrl: './products.component.css',
})
export class ProductsComponent implements OnInit {
  currentSubCategoryImage: any;
  openSubLists: { [key: string]: boolean } = {};
  @ViewChild('slider') slider!: ElementRef;
  colorOptions: string[] = ['white', 'black', 'red', 'yellow', 'blue', 'green'];

  filters = {
    inStock: true,
    notAvailable: true,
    priceRange: 250,
    minPrice: 0,
    maxPrice: 25000,
    colors: [] as string[],
    sizes: [] as string[],
    discountedOnly: false,
  };

  categories: any[] = [];
  subCategories: any[] = [];
  categoryTitle: string = 'All';
  currentCategoryName: string = 'All';
  currentCategoryImage: any;
  inStockCount: number = 0;
  outOfStockCount: number = 0;
  stockFilter: 'all' | 'outOfStock' | null = 'all';
  screenWidth: any;

  loading: boolean = true;
  loadError = false;
  products: any = [];
  nameQuery: string = '';
  sortBy = 'createdAt';
  sortDirection = 'desc';
  currentSortOption!: string;
  selectedSort: string = 'createdAtDesc';

  sortedProducts: Array<{ name: any; price: any }> = [];
  private hasQueryParams = false;
  currentPage = 1;
  totalPages: number[] = [];
  selectedProductIds: number[] = [];
  updatingFeaturedProductIds = new Set<number>();
  countProducts: number = 0;
  discount!: number;
  currentEmailSeller: string = '';
  emailSellers: string[] = [];
  currentSubCat: string = '';
  currentElementSizeOption!: string;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private productsService: ProductsService,
    private modalService: NgbModal,
    public toastService: ToastService,
    private authService: AuthService,
    private dashboardComponent: DashboardComponent,
    private dialog: MatDialog,
    public languageService: LanguageService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.currentPage = +params['page'] || 1;
      this.currentElementSizeOption = params['pageSize'] || '10';
      this.sortBy = params['sortBy'] || 'createdAt';
      this.sortDirection = params['sortDirection'] || 'desc';
      this.currentSubCat = params['categoryTitle'] || '';
      this.nameQuery = params['search'] || '';

      this.filters.minPrice = +params['minPrice'] || 0;
      this.filters.maxPrice = +params['maxPrice'] || 25000;
      this.filters.colors = params['colors']?.split(',') || [];
      this.filters.sizes = params['sizes']?.split(',') || [];
      this.filters.inStock = params['inStock'] === 'true';
      this.filters.notAvailable = params['notAvailable'] === 'true';
      this.syncStockFilterFromFilters();
      this.filters.discountedOnly = params['discountedOnly'] === 'true';

      this.currentSortOption = `${this.sortBy}${this.sortDirection
        .charAt(0)
        .toUpperCase()}${this.sortDirection.slice(1)}`;

      // ✅ ONLY HERE loading happens
      this.reloadProducts();
    });
  }

  /* ================================================= */
  /* ================= API LOGIC ===================== */
  /* ================================================= */

  private loadProducts$(): Observable<void> {
    let available: boolean | null = null;

    if (this.filters.inStock && !this.filters.notAvailable) available = true;
    else if (!this.filters.inStock && this.filters.notAvailable)
      available = false;

    return this.productsService
      .getAllProducts(
        this.sortBy,
        this.sortDirection,
        this.filters.minPrice,
        this.filters.maxPrice,
        this.filters.colors,
        this.filters.sizes,
        this.currentPage - 1,
        this.currentElementSizeOption,
        this.currentEmailSeller,
        this.currentSubCat,
        this.nameQuery,
        available,
        this.filters.discountedOnly,
      )
      .pipe(
        tap((res: PaginatedResponse<Product[]>) => {
          this.products = Array.isArray(res?.content) ? res.content : [];
          const responsePage = Number(res?.pageable?.pageNumber);
          this.currentPage = Number.isInteger(responsePage) && responsePage >= 0
            ? responsePage + 1
            : this.currentPage;
          this.totalPages = Array.from(
            { length: Math.max(0, Number(res?.totalPages) || 0) },
            (_, i) => i + 1,
          );
          this.countProducts = Number.isFinite(Number(res?.totalElements))
            ? Number(res.totalElements)
            : this.products.length;
        }),
        map(() => void 0),
      );
  }

  reloadProducts(): void {
    this.loading = true;
    this.loadError = false;

    this.loadProducts$().subscribe({
      next: () => (this.loading = false),
      error: () => {
        this.loading = false;
        this.loadError = true;
      },
    });
  }

  get inStockOnPage(): number {
    return this.products.filter((product: Product) => this.isProductInStock(product)).length;
  }

  get outOfStockOnPage(): number {
    return this.products.filter((product: Product) => !this.isProductInStock(product)).length;
  }

  setStockFilter(filter: 'all' | 'outOfStock'): void {
    this.stockFilter = filter;
    this.filters.inStock = false;
    this.filters.notAvailable = filter === 'outOfStock';
    this.updateQueryParams({
      page: 1,
      inStock: this.filters.inStock,
      notAvailable: this.filters.notAvailable,
    });
  }

  private syncStockFilterFromFilters(): void {
    if (!this.filters.inStock && this.filters.notAvailable) {
      this.stockFilter = 'outOfStock';
    } else if (!this.filters.inStock && !this.filters.notAvailable) {
      this.stockFilter = 'all';
    } else {
      this.stockFilter = null;
    }
  }

  getAvailableQuantity(product: Product): number {
    const variations = product.productVariations ?? product.productVariation;
    if (Array.isArray(variations) && variations.length > 0) {
      return variations.reduce((total, variation) => total + Math.max(0, Number(variation.quantity) || 0), 0);
    }

    const quantity = Number(product.allQuantity);
    return Number.isFinite(quantity) ? Math.max(0, quantity) : 0;
  }

  isProductInStock(product: Product): boolean {
    const variations = product.productVariations ?? product.productVariation;
    if (Array.isArray(variations) && variations.length > 0) {
      return this.getAvailableQuantity(product) > 0;
    }
    if (typeof product.inStock === 'boolean') {
      return product.inStock;
    }
    return this.getAvailableQuantity(product) > 0;
  }

  isUpdatingFeaturedProduct(productId: number): boolean {
    return this.updatingFeaturedProductIds.has(productId);
  }

  toggleFeaturedOnHome(product: Product): void {
    const featuredOnHome = !product.featuredOnHome;
    if (this.isUpdatingFeaturedProduct(product.productId) || (featuredOnHome && !this.isProductInStock(product))) {
      return;
    }

    this.updatingFeaturedProductIds.add(product.productId);
    this.productsService.setFeaturedOnHome(product.productId, featuredOnHome).subscribe({
      next: () => {
        product.featuredOnHome = featuredOnHome;
        this.updatingFeaturedProductIds.delete(product.productId);
        this.toastService.add(
          this.languageService.t(featuredOnHome ? 'productManagement.featuredAdded' : 'productManagement.featuredRemoved'),
          'success',
        );
      },
      error: () => {
        this.updatingFeaturedProductIds.delete(product.productId);
        this.toastService.add(this.languageService.t('productManagement.featuredUpdateFailed'), 'error');
      },
    });
  }

  get areAllProductsSelected(): boolean {
    return this.products.length > 0 && this.products.every((product: Product) =>
      this.selectedProductIds.includes(product.productId),
    );
  }

  get hasPartiallySelectedProducts(): boolean {
    const selectedOnPage = this.products.filter((product: Product) =>
      this.selectedProductIds.includes(product.productId),
    ).length;
    return selectedOnPage > 0 && selectedOnPage < this.products.length;
  }

  /* ================================================= */
  /* =================== ACTIONS ===================== */
  /* ================================================= */
  onSearch(): void {
    this.updateQueryParams({ page: 1, search: this.nameQuery });
  }

  clearSearch(): void {
    this.nameQuery = '';
    this.updateQueryParams({ page: 1, search: null });
  }

  onSortChange(value: string): void {
    // Change parameter type to string directly
    let sortBy = 'createdAt';
    let sortDirection = 'desc';

    switch (value) {
      case 'createdAtAsc':
        sortBy = 'createdAt';
        sortDirection = 'asc';
        break;
      case 'createdAtDesc':
        sortBy = 'createdAt';
        sortDirection = 'desc';
        break;
      case 'priceAsc':
        sortBy = 'price';
        sortDirection = 'asc';
        break;
      case 'priceDesc':
        sortBy = 'price';
        sortDirection = 'desc';
        break;
    }

    this.currentSortOption = value; // Update the current sort option
    this.updateQueryParams({ sortBy, sortDirection }); // Update the query parameters
  }
  onPageChange(page: number): void {
    this.updateQueryParams({ page });
  }

  onSizeElementChange(event: String): void {
    this.updateQueryParams({ pageSize: event, page: 1 });
  }

  onEmailChange(email: string): void {
    this.currentEmailSeller = email;
    this.updateQueryParams({ page: 1 });
  }

  onSubCatChange(subCat: string): void {
    this.currentSubCat = subCat;
    this.updateQueryParams({ page: 1, categoryTitle: subCat });
  }

  /* ================================================= */
  /* ===================== MODALS ==================== */
  /* ================================================= */

  open(): void {
    this.loading = false; // default

    const modalRef = this.modalService.open(AddProductComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      keyboard: false,
      windowClass: 'product-add-modal-window',
    });

    let added = false; // ⭐ track real add

    // ✅ Fired ONLY when product is successfully added
    modalRef.componentInstance.productAdded.subscribe(() => {
      added = true;
      this.loading = true; // 🔥 start loading AFTER modal closes
    });

    modalRef.result.then(
      (result) => {
        // ✅ Modal closed AFTER add
        if (result === 'added' && added) {
          this.reloadProducts();
          this.toastService.add(this.languageService.t('productManagement.added'), 'success');
        } else {
          // ❌ closed without add
          this.loading = false;
        }
      },
      () => {
        // ❌ dismissed (ESC / backdrop)
        this.loading = false;
      },
    );
  }

  edit(product: Product): void {
    const modalRef = this.modalService.open(EditProductComponent, {
      size: 'lg',
      centered: true,
      windowClass: 'product-editor-modal',
    });

    modalRef.componentInstance.product = product;

    modalRef.componentInstance.productAdded.subscribe(() => {
      this.reloadProducts();
      // this.dashboardComponent.fetchProductCount$().subscribe();
    });
  }

  /* ================================================= */
  /* =================== HELPERS ===================== */
  /* ================================================= */

  private updateQueryParams(params: any): void {
    const cleanedParams = Object.keys(params).reduce((acc, key) => {
      const value = params[key];

      acc[key] =
        value === undefined || value === null || value === ''
          ? null // this REMOVES the param from the URL
          : value;

      return acc;
    }, {} as any);

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: cleanedParams,
      queryParamsHandling: 'merge',
    });
  }

  deleteProduct(prodId: number): void {
    if (confirm(this.languageService.t('productManagement.confirmDelete'))) {
      this.productsService.deleteProduct(prodId).subscribe(
        () => {
          this.products = this.products.filter(
            (product: { productId: number }) => product.productId !== prodId,
          );
          this.selectedProductIds = this.selectedProductIds.filter((id) => id !== prodId);
          delete this.selectedProducts[prodId];
          this.countProducts = Math.max(0, this.countProducts - 1);
          this.reloadProducts();
          this.toastService.add(this.languageService.t('productManagement.deleted'), 'success');
          // this.dashboardComponent.fetchProductCount$().subscribe();
        },
        () => this.toastService.add(this.languageService.t('productManagement.deleteFailed'), 'error'),
      );
    }
  }
  deleteProducts(): void {
    if (this.selectedProductIds.length === 0) {
      this.toastService.add(this.languageService.t('productManagement.selectProducts'), 'warning');
    } else {
      if (confirm(this.languageService.t('productManagement.confirmDeleteSelected'))) {
        const deletedCount = this.selectedProductIds.length;
        this.loading = true;
        this.productsService.deleteProducts(this.selectedProductIds).subscribe(
          () => {
            this.selectedProductIds = []; // Clear the selection
            this.selectedProducts = {};
            this.countProducts = Math.max(0, this.countProducts - deletedCount);
            // this.dashboardComponent.fetchProductCount$().subscribe();
            this.reloadProducts();
            this.toastService.add(this.languageService.t('productManagement.deletedSelected'), 'success');
          },
          () => {
            this.loading = false;
            this.toastService.add(this.languageService.t('productManagement.deleteFailed'), 'error');
          },
        );
      }
    }
  }

  detailsProduct(prodId: number): void {
    this.router.navigate([`dashboard/products/${prodId}`]);
  }

  onDiscountChange(newValue: number): void {
    this.discount = newValue;
  }

  makeDiscount(): void {
    const discountValue = this.discount;
    if (isNaN(discountValue) || discountValue == null) {
      this.toastService.add(this.languageService.t('productManagement.invalidDiscount'), 'warning');
      return;
    }
    if (discountValue < 0 || discountValue > 100) {
      this.toastService.add(this.languageService.t('productManagement.invalidDiscount'), 'warning');
      return;
    }
    if (this.selectedProductIds.length === 0) {
      this.toastService.add(this.languageService.t('productManagement.selectProducts'), 'warning');
      return;
    }
    this.productsService
      .setDiscount(this.selectedProductIds, discountValue)
      .subscribe(
        () => {
          this.reloadProducts(); // Refresh the product list
          this.toastService.add(this.languageService.t('productManagement.discountApplied'), 'success');
        },
        () => this.toastService.add(this.languageService.t('productManagement.discountFailed'), 'error'),
      );
  }

  auth(): boolean {
    return this.authService.isLoggedIn();
  }
  // To track the selection state of each product
  selectedProducts: { [key: number]: boolean } = {};

  // Toggle all selections
  makeAllSelected(event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    const visibleProductIds = this.products.map((product: Product) => product.productId);
    this.products.forEach((product: Product) => {
      this.selectedProducts[product.productId] = isChecked;
    });
    if (isChecked) {
      this.selectedProductIds = Array.from(new Set([...this.selectedProductIds, ...visibleProductIds]));
    } else {
      this.selectedProductIds = this.selectedProductIds.filter((id) => !visibleProductIds.includes(id));
    }
  }

  // Toggle individual selection
  toggleProductSelection(productId: number): void {
    if (this.selectedProducts[productId]) {
      if (!this.selectedProductIds.includes(productId)) {
        this.selectedProductIds.push(productId);
      }
    } else {
      this.selectedProductIds = this.selectedProductIds.filter(
        (id) => id !== productId,
      );
    }
  }

  openFilterModal() {
    const dialogRef = this.dialog.open(ModelFilterComponent, {
      width: '560px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      panelClass: 'product-filter-dialog',
      data: {
        categoryTitle: this.categoryTitle,
        subCategories: this.subCategories ?? [],
        subCategoryName: this.currentSubCat,
        filters: this.filters,
        colorOptions: this.colorOptions,
        inStockCount: this.inStockCount,
        outOfStockCount: this.outOfStockCount,
        dashboardTheme: true,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.filters = { ...this.filters, ...result.filters };
        this.syncStockFilterFromFilters();
        this.currentSubCat = result.subCategoryName ?? '';
        this.updateQueryParams({
          page: 1,
          categoryTitle: this.currentSubCat,
          minPrice: this.filters.minPrice,
          maxPrice: this.filters.maxPrice,
          colors: this.filters.colors.join(','),
          sizes: this.filters.sizes.join(','),
          inStock: this.filters.inStock,
          notAvailable: this.filters.notAvailable,
          discountedOnly: this.filters.discountedOnly,
        });
      }
    });
  }
}
