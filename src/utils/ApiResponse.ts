export class ApiResponse<T> {
  constructor(
    public success: boolean,
    public message: string,
    public data?: T,
    public errors?: any
  ) {}

  static success<T>(data: T, message: string = 'Success') {
    return new ApiResponse<T>(true, message, data);
  }

  static error(message: string, errors?: any) {
    return new ApiResponse<any>(false, message, undefined, errors);
  }
}
