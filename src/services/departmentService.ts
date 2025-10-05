
import { DepartmentRepository } from "../repositories/departmentRepository";
import { ApiResponse } from "../utils/responseWrapper";

export class DepartmentService {
  private departmentRepository: DepartmentRepository;

  constructor() {
    this.departmentRepository = new DepartmentRepository();
  }

  async createDepartment(name: string) {
    try {

    const existingDepartment = await this.departmentRepository.findByName(name);
      if (existingDepartment) {
        return ApiResponse.error('Department with this name already exists');
      }
      const department = await this.departmentRepository.create({ name });
      return ApiResponse.success(department, 'Department created successfully');
    } catch (error: any) {
      throw new Error(`Failed to create department: ${error.message}`);
    }
  }

  async getDepartmentEmployees(
    departmentId: number, 
    page: number = 1, 
    limit: number = 10
  ): Promise<ApiResponse<any>> {
    try {
      const department = await this.departmentRepository.findEmployeesByDepartment(
        departmentId, 
        page, 
        limit
      );

      if (!department) {
        return ApiResponse.error('Department not found');
      }

      return ApiResponse.paginated(
        department.employees,
        page,
        limit,
        department.employees.length,
        'Employees retrieved successfully'
      );
    } catch (error: any) {
      throw new Error(`Failed to get department employees: ${error.message}`);
    }
  }
}