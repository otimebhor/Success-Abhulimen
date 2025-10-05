import { Column, CreateDateColumn, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Department } from "./department";
import { LeaveRequest } from "./leaveRequest";

@Entity('employees')
@Index(['email'], { unique: true })
@Index(['departmentId'])
export class Employee {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({type: 'number'})
  departmentId: number;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Department, department => department.employees)
  department: Department;

  @OneToMany(() => LeaveRequest, leaveRequest => leaveRequest.employee)
  leaveRequests: LeaveRequest[];
}