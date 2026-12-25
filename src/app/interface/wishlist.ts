export interface WishlistItem {
  id: number;
  productId: number;
  productTitle: string;
  price: number;
  discountedPrice: number | null;
  imageUrl: string | null;
  addedAt: string;
  color: string;
  size: string;
}
