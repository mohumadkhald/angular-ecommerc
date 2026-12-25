export interface Review {
  id: number;
  rating: number;
  comment: string | null;
  productId: number;
  productTitle: string;
  userId: number;
  userFirstname: string;
  userLastname: string;
  userImgUrl: string | null;
  createdAt: string;
}

export interface ReviewRequest {
  rating: number;
  comment?: string;
}
