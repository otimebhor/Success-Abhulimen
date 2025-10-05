import { DepartmentRepository } from "../repositories/departmentRepository";
import { EmployeeRepository } from "../repositories/employeeRepository";
import { ApiResponse } from "../utils/responseWrapper";


export class EmployeeService {
  private employeeRepository: EmployeeRepository;
  private departmentRepository: DepartmentRepository;

  constructor() {
    this.employeeRepository = new EmployeeRepository();
    this.departmentRepository = new DepartmentRepository();
  }

  async createEmployee(
    name: string, 
    email: string, 
    departmentId: number
  ){
    try {
      // Check if department exists
      const department = await this.departmentRepository.findById(departmentId);
      if (!department) {
        return ApiResponse.error('Department not found');
      }

      // Check if email already exists
      const existingEmployee = await this.employeeRepository.findByEmail(email);
      if (existingEmployee) {
        return ApiResponse.error('Employee with this email already exists');
      }

      const employee = await this.employeeRepository.create({
        name,
        email,
        departmentId,
      });

      return ApiResponse.success(employee, 'Employee created successfully');
    } catch (error: any) {
      throw new Error(`Failed to create employee: ${error.message}`);
    }
  }

  async getEmployeeWithLeaveHistory(id: number){
    try {
      const employee = await this.employeeRepository.findByIdWithLeaveHistory(id);
      
      if (!employee) {
        return ApiResponse.error('Employee not found');
      }

      return ApiResponse.success(employee, 'Employee retrieved successfully');
    } catch (error: any) {
      throw new Error(`Failed to get employee: ${error.message}`);
    }
  }
}