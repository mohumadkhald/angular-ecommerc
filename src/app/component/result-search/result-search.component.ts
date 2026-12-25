import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Product } from '../../interface/product';
import { ProductService } from '../../service/product.service';
import { CustomRangeSliderComponent } from '../custom-range-slider/custom-range-slider.component';
import { PaginationComponent } from '../pagination/pagination.component';
import { ProductCardComponent } from '../product-card/product-card.component';
import { SortOptionsComponent } from '../sort-options/sort-options.component';
import { ModelFilterComponent } from '../model-filter/model-filter.component';
import { MatDialog } from '@angular/material/dialog';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-result-search',
  standalone: true,
  templateUrl: './result-search.component.html',
  styleUrl: './result-search.component.css',
  imports: [
    CommonModule,
    ProductCardComponent,
    FormsModule,
    PaginationComponent,
    SortOptionsComponent,
    CustomRangeSliderComponent,
  ],
})
export class ResultSearchComponent implements OnInit {
  products: any[] = [];
  currentPage = 1;
  totalPages: number[] = [];
  colorOptions: string[] = ['white', 'black', 'red', 'yellow', 'blue', 'green'];
  filters = {
    inStock: true,
    notAvailable: true,
    priceRange: 250,
    minPrice: 0,
    maxPrice: 25000,
    colors: [] as string[],
    sizes: [] as string[],
  };
  subCategoryName!: string;
  categoryTitle!: string;
  productName!: string;
  sortBy = 'createdAt';
  sortDirection = 'desc';
  currentSortOption!: string;
  currentElementSizeOption: string = '';
  loading: boolean = true;
  currentCategoryName: string = '';
  currentCategoryImage: any;
  sortedProducts: Array<{ name: any; price: any }> = [];
  selectedSort: string = 'createdAtDesc';
  inStockCount: number = 0;
  outOfStockCount: number = 0;
  totalResults = 0;
  currentEmailSeller: string = '';
  display: boolean = false;
  currentCategoryId: any;

  constructor(
    private productService: ProductService,
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    public readonly languageService: LanguageService
  ) {}

  ngOnInit(): void {
    // Handle paramMap changes
    // this.route.paramMap.subscribe(
    //   (paramMap) => {
    //     this.hasQueryParams = false;

    //     // Load products if no query params present
    //     if (!this.hasQueryParams) {
    //       setTimeout(() => {
    //         this.loadProducts();
    //       }, 200);
    //     }
    //   },
    //   (error) => {}
    // );

    this.route.queryParams.subscribe((params) => {
      this.categoryTitle = params['category'] || 'all';
      this.productName = (params['search'] || '').trim();
      this.currentPage = Math.max(Number(params['page']) || 1, 1);

      this.filters.minPrice = params['minPrice'] !== undefined ? Number(params['minPrice']) : 0;
      this.filters.maxPrice = params['maxPrice'] !== undefined ? Number(params['maxPrice']) : 25000;
      this.filters.colors = params['colors'] ? params['colors'].split(',').filter(Boolean) : [];
      this.filters.sizes = params['sizes'] ? params['sizes'].split(',').filter(Boolean) : [];
      this.sortBy = params['sortBy'] || 'createdAt';
      this.sortDirection = params['sortDirection'] || 'desc';
      this.currentElementSizeOption = Math.min(Math.max(Number(params['pageSize']) || 20, 1), 100).toString();
      this.filters.inStock = params['inStock'] !== undefined ? params['inStock'] === 'true' : true;
      this.filters.notAvailable = params['notAvailable'] !== undefined ? params['notAvailable'] === 'true' : true;

      this.currentSortOption = `${this.sortBy}${this.sortDirection
        .charAt(0)
        .toUpperCase()}${this.sortDirection.slice(1)}`;

      if (this.productName) {
        this.loadProducts();
      } else {
        this.loading = false;
        this.products = [];
        this.totalPages = [];
        this.totalResults = 0;
        this.errorMessage = '';
        this.inStockCount = 0;
        this.outOfStockCount = 0;
      }
    });
  }

  errorMessage = '';

  loadProducts(): void {
    if (!this.productName) {
      this.loading = false;
      this.products = [];
      this.totalPages = [];
      this.totalResults = 0;
      this.inStockCount = 0;
      this.outOfStockCount = 0;
      return;
    }

    let available: boolean | null = null;
    if (this.filters.inStock && !this.filters.notAvailable) {
      available = true;
    } else if (!this.filters.inStock && this.filters.notAvailable) {
      available = false;
    }

    this.loading = true;
    this.errorMessage = '';
    this.productService.searchProducts(
      this.productName,
      this.categoryTitle?.toLowerCase() === 'all' ? undefined : this.categoryTitle,
      this.sortBy,
      this.sortDirection,
      this.filters.minPrice,
      this.filters.maxPrice,
      this.currentPage - 1,
      Number(this.currentElementSizeOption) || 20,
      this.filters.colors,
      this.filters.sizes,
      available
    ).subscribe({
      next: (response) => {
        this.products = (response.results || []).map((product) => {
          const variations = product.productVariations ?? product.productVariation ?? [];
          return {
            ...product,
            productVariations: variations,
            productVariation: variations,
            inStock: product.inStock ?? (
              product.allQuantity !== undefined
                ? product.allQuantity > 0
                : variations.some((variation) => Number(variation.quantity) > 0)
            ),
          };
        });
        this.currentPage = response.currentPage + 1;
        this.totalPages = Array.from({ length: response.totalPages }, (_, index) => index + 1);
        this.currentCategoryId = this.products[0]?.subCategory?.id;
        this.totalResults = response.totalResults ?? 0;
        this.loading = false;

        const stockCounts = ProductCardComponent.getStockCounts(this.products);
        this.inStockCount = stockCounts.inStockCount;
        this.outOfStockCount = stockCounts.outOfStockCount;
      },
      error: () => {
        this.loading = false;
        this.products = [];
        this.totalPages = [];
        this.totalResults = 0;
        this.inStockCount = 0;
        this.outOfStockCount = 0;
        this.errorMessage = 'Unable to load search results. Please try again.';
      },
    });
  }

  get activeFilterCount(): number {
    let count = this.filters.inStock !== this.filters.notAvailable ? 1 : 0;
    if (this.filters.minPrice > 0 || this.filters.maxPrice < 25000) count++;
    return count + this.filters.colors.length + this.filters.sizes.length;
  }

  retrySearch(): void {
    this.loadProducts();
  }

  redirectToDetails(id: number) {
    this.router.navigate([`product/details/${id}`]);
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
    const page = 1;
    this.updateQueryParams({ sortBy, sortDirection, page }); // Update the query parameters
  }

  onSizeElementChange(value: string) {
    const pageSize = value;
    const page = 1;
    this.updateQueryParams({ pageSize, page }); // Update the query parameters
  }

  onFilterChange(type?: 'inStock' | 'notAvailable'): void {
    if (type === 'inStock' && this.filters.inStock) {
      this.filters.notAvailable = false;
    } else if (type === 'notAvailable' && this.filters.notAvailable) {
      this.filters.inStock = false;
    }

    const page = 1;
    this.updateQueryParams({
      inStock: this.filters.inStock ? 'true' : 'false',
      notAvailable: this.filters.notAvailable ? 'true' : 'false',
      page,
    });

  }

  onPriceRangeChange(): void {
    const page = 1;
    this.updateQueryParams({
      minPrice: this.filters.minPrice,
      maxPrice: this.filters.maxPrice,
      page,
    });
  }

  onColorChange(color: string, event: Event): void {
    const checkbox = event.target as HTMLInputElement;

    if (checkbox.checked) {
      if (!this.filters.colors.includes(color)) {
        this.filters.colors.push(color);
      }
    } else {
      this.filters.colors = this.filters.colors.filter((c) => c !== color);
    }

    const page = 1;

    this.updateQueryParams({
      colors: this.filters.colors.length ? this.filters.colors.join(',') : null,
      page,
    });

  }

  onSizeChange(size: string, event: Event): void {
    const checkbox = event.target as HTMLInputElement;

    if (checkbox.checked) {
      if (!this.filters.sizes.includes(size)) {
        this.filters.sizes.push(size);
      }
    } else {
      this.filters.sizes = this.filters.sizes.filter((s) => s !== size);
    }

    const page = 1;

    this.updateQueryParams({
      sizes: this.filters.sizes.length ? this.filters.sizes.join(',') : null,
      page,
    });

  }

  onPageChange(page: number): void {
    this.updateQueryParams({ page });
  }
  scrollLeft(slider: HTMLElement) {
    const scrollAmount = slider.offsetWidth - slider.offsetWidth * 0.01;
    slider.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
  }

  scrollRight(slider: HTMLElement) {
    const scrollAmount = slider.offsetWidth - slider.offsetWidth * 0.01;
    slider.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  }

  openFilterModal() {
    const dialogRef = this.dialog.open(ModelFilterComponent, {
      width: '400px',
      maxWidth: 'calc(100vw - 24px)',
      panelClass: 'product-filter-dialog',
      data: {
        categoryTitle: this.categoryTitle,
        filters: this.filters,
        subCategoryName: this.subCategoryName,
        colorOptions: this.colorOptions,
        inStockCount: this.inStockCount,
        outOfStockCount: this.outOfStockCount,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.filters = { ...this.filters, ...result.filters };
        this.updateQueryParams({
          inStock: this.filters.inStock,
          notAvailable: this.filters.notAvailable,
          minPrice: this.filters.minPrice,
          maxPrice: this.filters.maxPrice,
          colors: this.filters.colors.length ? this.filters.colors.join(',') : null,
          sizes: this.filters.sizes.length ? this.filters.sizes.join(',') : null,
          page: 1,
        });
      }
    });
  }

  private updateQueryParams(params: any): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...this.route.snapshot.queryParams, ...params },
      queryParamsHandling: 'merge', // Merge with existing query params
    });
  }
}
