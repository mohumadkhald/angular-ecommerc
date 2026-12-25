// export interface Product {
//     id: number;
//     name_en: string;
//     price:number;
//     image: string;
//     code: Number;
//     images: Array<string>;
//     quentity: number;
//   }
// export interface PaginatedResponse {
//   content: Product[];
//   pageable: any;
//   totalPages: number;
//   totalElements: number;
//   last: boolean;
//   size: number;
//   number: number;
//   sort: any;
//   first: boolean;
//   numberOfElements: number;
//   empty: boolean;
// }

export interface Product {
  productId: number;
  productTitle: string;
  imageUrls: string[];
  sku?: string | null;
  price: number;
  discountPercent: number;
  discountPrice?: number;
  allQuantity?: number;
  featuredOnHome?: boolean;
  email?: string;
  inStock?: boolean;
  colorsAndSizes?: any;
  color?: string;
  size?: string;
  productVariation?: {
    color: string;
    size: string;
    quantity: number;
  }[];
  subCategory: {
    id: number;
    name: string;
    img: string | null;
    categoryId: number;
    description?: string;
    categoryName?: string;
  };
  productVariations?: {
    color: string;
    size: string;
    quantity: number;
  }[];
}

export interface PaginatedResponse<T> {
  totalElements: number;
  content: T;
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalPages: number;
}

export interface ProductSearchResponse {
  results: Product[];
  totalResults: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  query: string;
}