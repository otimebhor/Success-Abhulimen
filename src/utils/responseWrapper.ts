export class ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };

  constructor(success: boolean, data?: T, message?: string, pagination?: any) {
    this.success = success;
    this.data = data;
    this.message = message;
    this.pagination = pagination;
  }

  static success<T>(data: T, message?: string): ApiResponse<T> {
    return new ApiResponse(true, data, message);
  }

  static paginated<T>(
    data: T, 
    page: number, 
    limit: number, 
    total: number, 
    message?: string
  ): ApiResponse<T> {
    return new ApiResponse(true, data, message, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  }

  static error(message: string): ApiResponse<null> {
    return new ApiResponse(false, null, message);
  }
}