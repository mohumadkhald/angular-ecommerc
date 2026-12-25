import { Component, ElementRef, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { CommonModule } from '@angular/common';
import { SubCategoriesService } from '../../dashboard-service/sub-categories.service';
import { AddSubCategoryComponent } from '../add-sub-category/add-sub-category.component';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-subcategories',
  standalone: true,
  imports: [CommonModule, MatProgressSpinner],
  templateUrl: './subcategories.component.html',
  styleUrl: './subcategories.component.css',
})
export class SubcategoriesComponent {
  subCategories: any[] = [];
  currentPage = 1;
  readonly pageSize = 8;
  loading = true;
  hasError = false;
  searchTerm = '';
  constructor(
    private subCategoryService: SubCategoriesService,
    private authService: AuthService,
    private modalService: NgbModal,
    public toastService: ToastService,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.getAllCategories();
  }

  getAllCategories(): void {
    this.loading = this.subCategories.length === 0;
    this.hasError = false;
    this.subCategoryService.getAllSubCategories().subscribe({
      next: (data) => {
        this.subCategories = data || [];
        this.currentPage = Math.min(this.currentPage, Math.max(1, this.totalPages));
        this.loading = false;
      },
      error: () => {
        this.hasError = true;
        this.loading = false;
      },
    });
  }

  deleteSubCategory(subCategoryId: number): void {
    if (confirm(this.languageService.t('catalogAdmin.confirmDeleteSubCategory'))) {
      this.subCategoryService.deleteSubCategory(subCategoryId).subscribe({
        next: () => {
          this.subCategories = this.subCategories.filter((category) => category.id !== subCategoryId);
          this.currentPage = Math.min(this.currentPage, Math.max(1, this.totalPages));
          this.toastService.add(this.languageService.t('catalogAdmin.subCategoryDeleted'), 'success');
        },
        error: () => this.toastService.add(this.languageService.t('catalogAdmin.actionFailed'), 'error'),
      });
    }
  }

  open() {
    const modalRef = this.modalService.open(AddSubCategoryComponent, {
      size: 'lg',
      centered: true,
      windowClass: 'catalog-form-modal',
    });

    modalRef.componentInstance.categoryAdded.subscribe(() => {
      this.getAllCategories();
      this.toastService.add(this.languageService.t('catalogAdmin.subCategoryAdded'), 'success');
    });

    modalRef.result.catch(() => undefined);
  }
  update(category: any) {
    const modalRef = this.modalService.open(AddSubCategoryComponent, {
      size: 'lg',
      centered: true,
      windowClass: 'catalog-form-modal',
    });
    modalRef.componentInstance.subCat = category;
    modalRef.componentInstance.categoryAdded.subscribe(() => {
      this.getAllCategories();
      this.toastService.add(this.languageService.t('catalogAdmin.subCategoryUpdated'), 'success');
    });

    modalRef.result.catch(() => undefined);
  }

  currentCat: any;

  @ViewChild('fileInput')
  fileInput!: ElementRef;

  triggerFileInput(category: any): void {
    this.currentCat = category;
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      this.uploadImage(file, this.currentCat);
    }
  }

  uploadImage(file: File, category: any): void {
    this.subCategoryService.changePhoto(category.name, file, category.img).subscribe({
      next: (response) => {
        if (response === null) {
          this.toastService.add(this.languageService.t('catalogAdmin.imageUpdateFailed'), 'error');
          return;
        }
        this.toastService.add(this.languageService.t('catalogAdmin.imageUpdated'), 'success');
        this.subCategoryService.getAllSubCategories().subscribe((updated) => {
          this.subCategories = updated || [];
        });
      },
      error: () => this.toastService.add(this.languageService.t('catalogAdmin.imageUpdateFailed'), 'error'),
    });
  }
  

  get filteredSubCategories(): any[] {
    const query = this.searchTerm.trim().toLocaleLowerCase();
    return query
      ? this.subCategories.filter((category) =>
        `${category.name || ''} ${category.categoryName || ''}`.toLocaleLowerCase().includes(query))
      : this.subCategories;
  }

  get totalPages(): number {
    return Math.ceil(this.filteredSubCategories.length / this.pageSize);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  get paginatedSubCategories(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredSubCategories.slice(start, start + this.pageSize);
  }

  onSearch(value: string): void {
    this.searchTerm = value;
    this.currentPage = 1;
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }


  auth(): boolean {
    return this.authService.isLoggedIn();
  }
}
