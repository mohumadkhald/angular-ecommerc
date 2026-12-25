import { CommonModule } from '@angular/common';
import { Component, HostListener, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { CapitalizePipe } from '../../pipe/capitalize.pipe';
import { CustomRangeSliderComponent } from '../custom-range-slider/custom-range-slider.component';
import { LanguageService } from '../../service/language.service';
import { ThemeService } from '../../service/theme.service';

@Component({
  selector: 'app-model-filter',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    CapitalizePipe,
    FormsModule,
    CustomRangeSliderComponent,
  ],
  templateUrl: './model-filter.component.html',
  styleUrl: './model-filter.component.css',
})
export class ModelFilterComponent {
  sizeDisplayMap: { [key: string]: string } = {
    small: 'S',
    medium: 'M',
    large: 'L',
    extra_large: 'XL'
  };
  categoryTitle: string | null;
  subCategories: any[];
  filters: any;
  subCategoryName: string | null;
  colorOptions: string[];
  inStockCount: number;
  outOfStockCount: number;
  activeSub: any;
  maxPriceLimit: number;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: any,
    public dialogRef: MatDialogRef<ModelFilterComponent>,
    public languageService: LanguageService,
    public themeService: ThemeService,
  ) {
    this.categoryTitle = data.categoryTitle;
    this.subCategories = data.subCategories ?? [];
    this.maxPriceLimit = Number(data.maxPriceLimit) || 25000;
    this.filters = {
      minPrice: 0,
      maxPrice: this.maxPriceLimit,
      inStock: false,
      notAvailable: false,
      discountedOnly: false,
      colors: [],
      sizes: [],
      ...data.filters,
    };
    this.filters.colors = Array.isArray(this.filters.colors) ? this.filters.colors : [];
    this.filters.sizes = Array.isArray(this.filters.sizes) ? this.filters.sizes : [];
    this.subCategoryName = data.subCategoryName;
    this.colorOptions = data.colorOptions ?? [];
    this.inStockCount = data.inStockCount ?? 0;
    this.outOfStockCount = data.outOfStockCount ?? 0;
    this.activeSub = data.subCategoryName;
  }

  ngOnInit(): void { }

  // Just set the active subcategory; don't close yet
  setActiveSub(subName: string): void {
    this.activeSub = subName;
  }

  // Apply all changes at once
  applyFilters(): void {
    this.dialogRef.close({
      subCategoryName: this.activeSub,
      filters: this.filters,
    });
  }

  resetFilters(): void {
    this.activeSub = this.subCategoryName;
    this.filters = {
      minPrice: 0,
      maxPrice: this.maxPriceLimit,
      inStock: true,
      notAvailable: true,
      discountedOnly: false,
      colors: [],
      sizes: [],
    };
  }

  onColorToggle(event: Event): void {
    const input = event.target as HTMLInputElement;
    const color = input.value;

    if (input.checked) {
      if (!this.filters.colors.includes(color)) {
        this.filters.colors.push(color);
      }
    } else {
      this.filters.colors = this.filters.colors.filter((c: string) => c !== color);
    }
  }

  onSizeToggle(event: Event): void {
    const input = event.target as HTMLInputElement;
    const size = input.value;

    if (input.checked) {
      if (!this.filters.sizes.includes(size)) {
        this.filters.sizes.push(size);
      }
    } else {
      this.filters.sizes = this.filters.sizes.filter((s: string) => s !== size);
    }
  }

  colorLabel(color: string): string {
    const key = `productFilter.colorOptions.${color.toLowerCase()}`;
    const label = this.languageService.t(key);
    return label === key ? color : label;
  }
}

