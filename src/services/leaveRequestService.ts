import { LeaveRequest, LeaveRequestStatus } from "../entities/leaveRequest";
import { EmployeeRepository } from "../repositories/employeeRepository";
import { LeaveRequestRepository } from "../repositories/leaveRequestRepository";
import { ApiResponse } from "../utils/responseWrapper";
import { QueueService } from "./queueService";


export class LeaveRequestService {
  private leaveRequestRepository: LeaveRequestRepository;
  private employeeRepository: EmployeeRepository;
  private queueService: QueueService;

  constructor() {
    this.leaveRequestRepository = new LeaveRequestRepository();
    this.employeeRepository = new EmployeeRepository();
    this.queueService = new QueueService();
  }

  async createLeaveRequest(
  employeeId: number,
  startDate: Date,
  endDate: Date
) {
  try {
    // Validate dates
    if (startDate >= endDate) {
      return ApiResponse.error('Start date must be before end date');
    }

    // Check if employee exists
    const employee = await this.employeeRepository.findById(employeeId);
    if (!employee) {
      return ApiResponse.error('Employee not found');
    }

    // Check for overlapping leave requests
    const overlappingLeave = await this.leaveRequestRepository.findPendingByEmployeeAndDateRange(
      employeeId,
      startDate,
      endDate
    );

    if (overlappingLeave) {
      return ApiResponse.error('Employee already has a pending leave request for this period');
    }

    // Calculate duration and determine initial status
    const durationMs = endDate.getTime() - startDate.getTime();
    const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24)) + 1;

    let initialStatus: LeaveRequestStatus;
    
    // Apply business rule immediately
    if (durationDays <= 2) {
      initialStatus = LeaveRequestStatus.APPROVED;
    } else {
      initialStatus = LeaveRequestStatus.PENDING_APPROVAL;
    }

    // Create leave request with determined status
    const leaveRequest = await this.leaveRequestRepository.create({
      employeeId,
      startDate,
      endDate,
      status: initialStatus,
    });

    // Still publish to queue for logging/audit purposes, but status is already set
    await this.queueService.publishLeaveRequest(leaveRequest);

    return ApiResponse.success(leaveRequest, 'Leave request created successfully');
  } catch (error) {
    console.error('Error creating leave request:', error);
    return ApiResponse.error('Failed to create leave request');
  }
}
  async processLeaveRequest(leaveRequest: LeaveRequest): Promise<boolean> {
    try {
      // Calculate leave duration in days
      const durationMs = leaveRequest.endDate.getTime() - leaveRequest.startDate.getTime();
      const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24)) + 1; // Inclusive of both dates

      console.log(`Processing leave request ${leaveRequest.id}, duration: ${durationDays} days`);

      let newStatus: LeaveRequestStatus;
      
      // Business rule: Auto-approve short leaves ≤ 2 days
      if (durationDays <= 2) {
        newStatus = LeaveRequestStatus.APPROVED;
        console.log(`Auto-approving leave request ${leaveRequest.id} (${durationDays} days)`);
      } else {
        newStatus = LeaveRequestStatus.PENDING_APPROVAL;
        console.log(`Leave request ${leaveRequest.id} requires manual approval (${durationDays} days)`);
      }

      // Update leave request status
      const updated = await this.leaveRequestRepository.updateStatus(leaveRequest.id, newStatus);
      
      if (!updated) {
        console.error(`Failed to update status for leave request ${leaveRequest.id}`);
        return false;
      }

      console.log(`Leave request ${leaveRequest.id} processed successfully: ${newStatus}`);
      return true;
    } catch (error) {
      console.error(`Error processing leave request ${leaveRequest.id}:`, error);
      return false;
    }
  }

  async getLeaveRequestById(id: number) {
    try {
      const leaveRequest = await this.leaveRequestRepository.findById(id);
      
      if (!leaveRequest) {
        return ApiResponse.error('Leave request not found');
      }

      return ApiResponse.success(leaveRequest, 'Leave request retrieved successfully');
    } catch (error) {
      console.error('Error getting leave request:', error);
      return ApiResponse.error('Failed to retrieve leave request');
    }
  }

  async getEmployeeLeaveRequests(employeeId: number) {
    try {
      // Check if employee exists
      const employee = await this.employeeRepository.findById(employeeId);
      if (!employee) {
        return ApiResponse.error('Employee not found');
      }

      const leaveRequests = await this.leaveRequestRepository.findByEmployeeId(employeeId);
      
      return ApiResponse.success(leaveRequests, 'Leave requests retrieved successfully');
    } catch (error) {
      console.error('Error getting employee leave requests:', error);
      return ApiResponse.error('Failed to retrieve leave requests');
    }
  }

  async updateLeaveRequestStatus(
    id: number, 
    status: LeaveRequestStatus
  ){
    try {
      const leaveRequest = await this.leaveRequestRepository.findById(id);
      
      if (!leaveRequest) {
        return ApiResponse.error('Leave request not found');
      }

      // Validate status transition
      if (!this.isValidStatusTransition(leaveRequest.status, status)) {
        return ApiResponse.error('Invalid status transition');
      }

      const updated = await this.leaveRequestRepository.updateStatus(id, status);
      
      if (!updated) {
        return ApiResponse.error('Failed to update leave request status');
      }

      return ApiResponse.success(updated, 'Leave request status updated successfully');
    } catch (error) {
      console.error('Error updating leave request status:', error);
      return ApiResponse.error('Failed to update leave request status');
    }
  }

  private isValidStatusTransition(currentStatus: LeaveRequestStatus, newStatus: LeaveRequestStatus): boolean {
    const validTransitions: Record<LeaveRequestStatus, LeaveRequestStatus[]> = {
      [LeaveRequestStatus.PENDING]: [LeaveRequestStatus.APPROVED, LeaveRequestStatus.REJECTED, LeaveRequestStatus.PENDING_APPROVAL],
      [LeaveRequestStatus.PENDING_APPROVAL]: [LeaveRequestStatus.APPROVED, LeaveRequestStatus.REJECTED],
      [LeaveRequestStatus.APPROVED]: [LeaveRequestStatus.REJECTED], // Can revoke approval
      [LeaveRequestStatus.REJECTED]: [LeaveRequestStatus.APPROVED], // Can approve after rejection
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  // Additional business logic methods
  async getLeaveRequestsByStatus(status: LeaveRequestStatus){
    try {
      // This would need a new repository method
      const leaveRequests = await this.leaveRequestRepository.findAllByStatus(status);
      return ApiResponse.success(leaveRequests, 'Leave requests retrieved successfully');
    } catch (error) {
      console.error('Error getting leave requests by status:', error);
      return ApiResponse.error('Failed to retrieve leave requests');
    }
  }

  async getDepartmentLeaveRequests(departmentId: number) {
    try {
      // Get leave requests for all employees in a department
      const leaveRequests = await this.leaveRequestRepository.findByDepartmentId(departmentId);
      return ApiResponse.success(leaveRequests, 'Department leave requests retrieved successfully');
    } catch (error) {
      console.error('Error getting department leave requests:', error);
      return ApiResponse.error('Failed to retrieve department leave requests');
    }
  }
}