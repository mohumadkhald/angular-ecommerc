export interface Issue {
  id: number;
  title: string;
  description: string;
  type: 'bug' | 'feature' | 'complaint' | 'error' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  userId: number;
  userEmail?: string;
  screenshot?: string;
  errorTrace?: string;
  browserInfo?: string;
  pageUrl?: string;
  isRead: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface IssueReport {
  title: string;
  description: string;
  type: 'bug' | 'feature' | 'complaint' | 'error' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  userEmail?: string;
  screenshot?: File | null;
  pageUrl?: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}
