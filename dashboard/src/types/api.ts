export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface PaginationMeta{
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T> {
  pagination: PaginationMeta;
}


