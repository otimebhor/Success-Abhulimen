import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Employee } from "./employee";

export enum LeaveRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PENDING_APPROVAL = 'PENDING_APPROVAL'
}

@Entity('leave_requests')
@Index(['employeeId'])
@Index(['status'])
@Index(['startDate', 'endDate'])
export class LeaveRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'number' })
  employeeId: number;

  @Column({ type: 'date' })
  startDate: Date;

  @Column({ type: 'date' })
  endDate: Date;

  @Column({
    type: 'enum',
    enum: LeaveRequestStatus,
    default: LeaveRequestStatus.PENDING
  })
  status: LeaveRequestStatus;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Employee, employee => employee.leaveRequests)
  employee: Employee;
}
