import { Employee } from "../entities/employee";
import { BaseRepository } from "./baseRepository";

export class EmployeeRepository extends BaseRepository<Employee> {
  constructor() {
    super(Employee);
  }

  async findByIdWithLeaveHistory(id: number): Promise<Employee | null> {
    return this.repository
      .createQueryBuilder('employee')
      .leftJoinAndSelect('employee.leaveRequests', 'leaveRequest')
      .leftJoinAndSelect('employee.department', 'department')
      .where('employee.id = :id', { id })
      .orderBy('leaveRequest.createdAt', 'DESC')
      .getOne();
  }

  async findByEmail(email: string): Promise<Employee | null> {
    return this.repository.findOne({ where: { email } });
  }
}