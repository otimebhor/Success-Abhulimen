import { LeaveRequest, LeaveRequestStatus } from "../entities/leaveRequest";
import { BaseRepository } from "./baseRepository";


export class LeaveRequestRepository extends BaseRepository<LeaveRequest> {
  constructor() {
    super(LeaveRequest);
  }

  async findByEmployeeId(employeeId: number): Promise<LeaveRequest[]> {
    return this.repository.find({ 
      where: { employeeId },
      order: { createdAt: 'DESC' }
    });
  }

  async updateStatus(id: number, status: LeaveRequestStatus): Promise<LeaveRequest | null> {
    await this.repository.update(id, { status });
    return this.findById(id);
  }

  async findPendingByEmployeeAndDateRange(
    employeeId: number, 
    startDate: Date, 
    endDate: Date
  ): Promise<LeaveRequest | null> {
    return this.repository
      .createQueryBuilder('leaveRequest')
      .where('leaveRequest.employeeId = :employeeId', { employeeId })
      .andWhere('leaveRequest.status IN (:...statuses)', { 
        statuses: [LeaveRequestStatus.PENDING, LeaveRequestStatus.PENDING_APPROVAL] 
      })
      .andWhere(
        '(leaveRequest.startDate BETWEEN :startDate AND :endDate OR leaveRequest.endDate BETWEEN :startDate AND :endDate)',
        { startDate, endDate }
      )
      .getOne();
  }

    async findByDepartmentId(departmentId: number): Promise<any[]> {
    return this.repository
      .createQueryBuilder('leaveRequest')
      .leftJoinAndSelect('leaveRequest.employee', 'employee')
      .leftJoinAndSelect('employee.department', 'department')
      .where('employee.departmentId = :departmentId', { departmentId })
      .orderBy('leaveRequest.createdAt', 'DESC')
      .getMany();
  }

  async findAllByStatus(status: LeaveRequestStatus): Promise<LeaveRequest[]> {
    return this.repository.find({
      where: { status },
      relations: ['employee', 'employee.department'],
      order: { createdAt: 'DESC' }
    });
  }

}