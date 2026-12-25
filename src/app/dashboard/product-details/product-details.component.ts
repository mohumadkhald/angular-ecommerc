import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, takeUntil } from 'rxjs';
import { ProductsService } from '../../dashboard-service/products.service';
import { Prod } from '../../interface/product-all-details';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { SetVariationsComponent } from '../set-variations/set-variations.component';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [CommonModule, MatProgressSpinner],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.css',
})
export class ProductDetailsComponent implements OnInit, OnDestroy {
  private destroyRef = inject(DestroyRef);
  product: Prod | undefined;
  loading: boolean = true;
  productId!: number;
  mainImage: string | null = null;
  private mainImageIndex = -1;
  private productRequest$ = new Subject<void>();

  get images(): string[] {
    return this.product?.imageUrls ?? [];
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductsService,
    private modalService: NgbModal,
    public toastService: ToastService,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.productRequest$.next();
      const productId = Number(params.get('id'));
      if (!Number.isInteger(productId) || productId < 1) {
        this.product = undefined;
        this.loading = false;
        return;
      }

      this.productId = productId;
      this.product = undefined;
      this.loading = true;
      this.loadProductDetails();
    });
  }

  ngOnDestroy(): void {
    this.productRequest$.next();
    this.productRequest$.complete();
  }

  backToProducts(): void {
    this.router.navigate(['/dashboard/products']);
  }

  onUpdate(productId: number) {
    if (!this.product) return;
    const product = this.product;

    const modalRef = this.modalService.open(SetVariationsComponent, {
      size: 'lg',
      centered: true,
    });
    modalRef.componentInstance.productId = productId;
    const firstVariation = product.productVariation[0];
    modalRef.componentInstance.color = firstVariation?.color || 'no_color';
    modalRef.componentInstance.size = firstVariation?.size || '';
    modalRef.componentInstance.lastQuantity = firstVariation?.quantity ?? product.allQuantity ?? 0;
    modalRef.componentInstance.variationAdded.subscribe(() => {
      this.loadProductDetails(); // Reload product details without reloading the page
    });
    modalRef.result.then(
      (result) => {
        if (result === 'added') {
          this.toastService.add(this.languageService.t('productDetails.variationsSuccess'), 'success');
        }
      },
      () => {}
    );
  }

  onDelete() {
    if (!this.product) return;
    const productId = this.product.productId;

    if (confirm(this.languageService.t('productDetails.deleteConfirm'))) {
      this.productService.deleteProduct(productId).subscribe(
        () => {
          this.toastService.add(this.languageService.t('productDetails.deleteSuccess'), 'success');

          this.backToProducts();
        },
        () => {
          this.toastService.add(this.languageService.t('productDetails.deleteError'), 'error');
        }
      );
    }
  }
  @ViewChild('fileInput')
  fileInput!: ElementRef;
  triggerFileInput() {
    this.fileInput?.nativeElement.click();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) this.uploadImage(file);
  }

  setMainImage(imgIndex: number) {
    const image = this.images[imgIndex];
    if (!image) return;

    this.mainImage = image;
    this.mainImageIndex = imgIndex;
    sessionStorage.setItem(
      `mainImageIndex-${this.productId}`,
      imgIndex.toString()
    );
    sessionStorage.setItem(`mainImage-${this.productId}`, image);
  }

  loadProductDetails(): void {
    this.productRequest$.next();
    this.productService.getProductDetails(this.productId)
      .pipe(takeUntil(this.productRequest$), takeUntilDestroyed(this.destroyRef))
      .subscribe(
      (data: Prod) => {
        if (!data) {
          this.product = undefined;
          this.loading = false;
          return;
        }

        this.product = {
          ...data,
          imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
          productVariation: Array.isArray(data.productVariation) ? data.productVariation : [],
        };
        this.loading = false;

        const savedIndexStr = sessionStorage.getItem(
          `mainImageIndex-${this.productId}`
        );
        const savedIndex = savedIndexStr ? Number(savedIndexStr) : -1;
        const savedImage = sessionStorage.getItem(`mainImage-${this.productId}`);

        if (savedIndex >= 0 && savedIndex < this.images.length) {
          this.mainImageIndex = savedIndex;
          this.mainImage = this.images[savedIndex];
        } else if (savedImage && this.images.includes(savedImage)) {
          this.mainImageIndex = this.images.indexOf(savedImage);
          this.mainImage = savedImage;
        } else {
          this.mainImageIndex = this.images.length ? 0 : -1;
          this.mainImage = this.images[0] || null;
        }
      },
      () => {
        this.product = undefined;
        this.loading = false;
      }
    );
  }

  // Optional helper for template
  getSavedMainImageIndex(): number {
    return this.mainImageIndex;
  }

  uploadImage(file: File) {
    if (!this.product) return;
    const product = this.product;

    this.productService
      .changePhoto(product.productTitle, file, this.mainImage || '')
      .subscribe(
        (response: any) => {
          if (!response?.newImageUrl) {
            this.toastService.add(this.languageService.t('productDetails.imageError'), 'error');
            return;
          }

          const newImg = response.newImageUrl;
          if (!product.imageUrls.includes(newImg)) product.imageUrls.push(newImg);
          this.setMainImage(product.imageUrls.indexOf(newImg));

          this.toastService.add(
            this.languageService.t('productDetails.imageSuccess'),
            'success'
          );

          this.loadProductDetails();
        },
        () => {
          this.toastService.add(this.languageService.t('productDetails.imageError'), 'error');
        }
      );
  }
}
