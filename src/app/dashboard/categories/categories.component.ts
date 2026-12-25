import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CategoriesService } from '../../dashboard-service/categories.service';
import { SubCategoriesService } from '../../dashboard-service/sub-categories.service';
import { AuthService } from '../../service/auth.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { CommonModule } from '@angular/common';
import { AddCategoryComponent } from '../add-category/add-category.component';
import { CategoryUpdateService } from '../../dashboard-service/category-update.service';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { catchError, forkJoin, of } from 'rxjs';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, MatProgressSpinner],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.css',
})
export class CategoriesComponent implements OnInit {
  categories: any[] = [];
  subCategoryCounts: { [key: string]: number } = {};
  currentPage = 1;
  readonly pageSize = 8;
  loading = true;
  hasError = false;
  searchTerm = '';

  constructor(
    private categoryService: CategoriesService,
    private subCategoryService: SubCategoriesService,
    private authService: AuthService,
    private modalService: NgbModal,
    public toastService: ToastService,
    public languageService: LanguageService,
    private categoryUpdateService: CategoryUpdateService
  ) {}

  ngOnInit(): void {
    this.getAllCategories();
  }

  getAllCategories(refresh = false): void {
    this.loading = this.categories.length === 0;
    this.hasError = false;
    const categories$ = refresh
      ? this.categoryService.refreshCategories()
      : this.categoryService.getAllCategories();

    forkJoin({
      categories: categories$,
      subCategories: this.subCategoryService.getAllSubCategories().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ categories, subCategories }) => {
        this.categories = categories || [];
        this.subCategoryCounts = (subCategories || []).reduce((counts: { [key: string]: number }, item: any) => {
          const categoryId = String(item.categoryId);
          counts[categoryId] = (counts[categoryId] || 0) + 1;
          return counts;
        }, {});
        this.currentPage = Math.min(this.currentPage, Math.max(1, this.totalPages));
        this.loading = false;
      },
      error: () => {
        this.hasError = true;
        this.loading = false;
      },
    });
  }

  deleteCategory(catId: number): void {
    if (confirm(this.languageService.t('catalogAdmin.confirmDeleteCategory'))) {
      this.categoryService.deleteCategory(catId).subscribe(
        () => {
          this.categories = this.categories.filter(
            (category) => category.categoryId !== catId
          );
          this.currentPage = Math.min(this.currentPage, Math.max(1, this.totalPages));
          this.toastService.add(this.languageService.t('catalogAdmin.categoryDeleted'), 'success');
          this.categoryUpdateService.notifyCategoryUpdate();
          this.getAllCategories(true);
        },
        () => this.toastService.add(this.languageService.t('catalogAdmin.actionFailed'), 'error')
      );
    }
  }

  open() {
    const modalRef = this.modalService.open(AddCategoryComponent, {
      size: 'lg',
      centered: true,
      windowClass: 'catalog-form-modal',
    });

    modalRef.componentInstance.categoryAdded.subscribe(() => {
      this.toastService.add(this.languageService.t('catalogAdmin.categoryAdded'), 'success');
      this.categoryUpdateService.notifyCategoryUpdate();
      this.getAllCategories(true);
    });

    modalRef.result.then(
      (result) => {},
      (reason) => {}
    );
  }

  update(cat: number) {
    const modalRef = this.modalService.open(AddCategoryComponent, {
      size: 'lg',
      centered: true,
      windowClass: 'catalog-form-modal',
    });
    modalRef.componentInstance.cat = cat;
    modalRef.result;
    modalRef.componentInstance.categoryAdded.subscribe(() => {
      this.toastService.add(this.languageService.t('catalogAdmin.categoryUpdated'), 'success');
      this.categoryUpdateService.notifyCategoryUpdate();
      this.getAllCategories(true);
    });

    modalRef.result.then(
      (result) => {},
      (reason) => {}
    );
  }

  getCountOfSubCats(categoryId: number): number {
    return this.subCategoryCounts[String(categoryId)] || 0;
  }
  auth(): boolean {
    return this.authService.isLoggedIn();
  }

  showChangeImageButton = false;
  currentCat: any;

  @ViewChild('fileInput')
  fileInput!: ElementRef;
  triggerFileInput(c: any) {
    this.currentCat = c;
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      this.uploadImage(file, this.currentCat);
    }
  }
  uploadImage(file: File, category: any) {
    this.categoryService
      .changePhoto(category.categoryTitle, file, category.img)
      .subscribe(
        (response) => {
          if (response === null) {
            this.toastService.add(this.languageService.t('catalogAdmin.imageUpdateFailed'), 'error');
            return;
          }
          this.toastService.add(this.languageService.t('catalogAdmin.imageUpdated'), 'success');
          this.getAllCategories(true);
        },
        (error) => {
          this.toastService.add(this.languageService.t('catalogAdmin.imageUpdateFailed'), 'error');
        }
      );
  }

  get filteredCategories(): any[] {
    const query = this.searchTerm.trim().toLocaleLowerCase();
    return query
      ? this.categories.filter((category) => String(category.categoryTitle || '').toLocaleLowerCase().includes(query))
      : this.categories;
  }

  get totalPages(): number {
    return Math.ceil(this.filteredCategories.length / this.pageSize);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  get paginatedCategories(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredCategories.slice(start, start + this.pageSize);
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
}