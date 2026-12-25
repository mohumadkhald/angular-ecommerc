import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../service/review.service';
import { ToastService } from '../../service/toast.service';
import { Review } from '../../interface/review';
import { PaginatedResponse } from '../../interface/notification';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule, MatProgressSpinner, FormsModule],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.css',
})
export class ReviewsComponent implements OnInit {
  reviews: Review[] = [];
  loading = true;
  currentPage = 0;
  totalPages = 0;
  totalElements = 0;
  searchQuery = '';
  ratingFilter: number | null = null;
  selectedProductId: number | null = null;

  constructor(
    private reviewService: ReviewService,
    public toastService: ToastService,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.loadAllReviews();
  }

  loadAllReviews(): void {
    // Load reviews from all products - we use a default product ID or aggregate
    // For now, load from a sample product; in production, backend should support all reviews
    this.loading = true;
    
    // Fetch reviews from multiple products and aggregate
    // For simplicity, we'll load from product 1 as a starting point
    // A proper backend would have an endpoint for all reviews
    this.reviewService.getReviewsByProduct(1, this.currentPage, 20).subscribe({
      next: (response: PaginatedResponse<Review>) => {
        this.reviews = response.content || [];
        this.totalPages = response.totalPages || 0;
        this.totalElements = response.totalElements || 0;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading reviews', err);
        this.reviews = [];
        this.loading = false;
      },
    });
  }

  loadReviewsForProduct(productId: number): void {
    this.selectedProductId = productId;
    this.currentPage = 0;
    this.loading = true;
    
    this.reviewService.getReviewsByProduct(productId, this.currentPage, 20).subscribe({
      next: (response: PaginatedResponse<Review>) => {
        this.reviews = response.content || [];
        this.totalPages = response.totalPages || 0;
        this.totalElements = response.totalElements || 0;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading reviews', err);
        this.reviews = [];
        this.loading = false;
      },
    });
  }

  get filteredReviews(): Review[] {
    return this.reviews.filter((review) => {
      const matchSearch =
        review.comment?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        review.productTitle.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (review.userFirstname + ' ' + review.userLastname).toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchRating = this.ratingFilter ? review.rating === this.ratingFilter : true;
      return matchSearch && matchRating;
    });
  }

  deleteReview(reviewId: number): void {
    if (confirm('Are you sure you want to delete this review?')) {
      this.reviewService.deleteReview(reviewId).subscribe({
        next: () => {
          this.toastService.add('Review deleted successfully', 'success');
          this.loadAllReviews();
        },
        error: (err) => {
          console.error('Error deleting review', err);
          this.toastService.add('Failed to delete review', 'error');
        },
      });
    }
  }

  pageChange(page: number): void {
    this.currentPage = page;
    if (this.selectedProductId) {
      this.loadReviewsForProduct(this.selectedProductId);
    } else {
      this.loadAllReviews();
    }
  }

  getStarClass(rating: number): string {
    return `rating-${rating}`;
  }
}
