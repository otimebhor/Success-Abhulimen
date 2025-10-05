import { Employee } from "../../entities/employee";
import { LeaveRequest, LeaveRequestStatus } from "../../entities/leaveRequest";
import { EmployeeRepository } from "../../repositories/employeeRepository";
import { LeaveRequestRepository } from "../../repositories/leaveRequestRepository";
import { LeaveRequestService } from "../../services/leaveRequestService";

jest.mock('../../repositories/leaveRequestRepository');
jest.mock('../../repositories/employeeRepository');
jest.mock('../../services/queueService');

describe('LeaveRequestService - Business Rules', () => {
  let leaveRequestService: LeaveRequestService;
  let mockLeaveRequestRepo: jest.Mocked<LeaveRequestRepository>;
  let mockEmployeeRepo: jest.Mocked<EmployeeRepository>;

  beforeEach(() => {
    mockLeaveRequestRepo = new LeaveRequestRepository() as jest.Mocked<LeaveRequestRepository>;
    mockEmployeeRepo = new EmployeeRepository() as jest.Mocked<EmployeeRepository>;
    
    leaveRequestService = new LeaveRequestService();
    (leaveRequestService as any).leaveRequestRepository = mockLeaveRequestRepo;
    (leaveRequestService as any).employeeRepository = mockEmployeeRepo;
  });

  describe('Auto-approval logic', () => {
    it('should auto-approve leave requests ≤ 2 days', async () => {
      // Arrange
      const leaveRequest = {
        id: 1,
        employeeId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-02'), // 2 days
        status: LeaveRequestStatus.PENDING,
        createdAt: new Date(),
      } as LeaveRequest;

      mockLeaveRequestRepo.updateStatus.mockResolvedValue({
        ...leaveRequest,
        status: LeaveRequestStatus.APPROVED,
      } as LeaveRequest);

      // Act
      const result = await leaveRequestService.processLeaveRequest(leaveRequest);

      // Assert
      expect(result).toBe(true);
      expect(mockLeaveRequestRepo.updateStatus).toHaveBeenCalledWith(
        1,
        LeaveRequestStatus.APPROVED
      );
    });

    it('should mark leave requests > 2 days as PENDING_APPROVAL', async () => {
      // Arrange
      const leaveRequest = {
        id: 1,
        employeeId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-05'), // 5 days
        status: LeaveRequestStatus.PENDING,
        createdAt: new Date(),
      } as LeaveRequest;

      mockLeaveRequestRepo.updateStatus.mockResolvedValue({
        ...leaveRequest,
        status: LeaveRequestStatus.PENDING_APPROVAL,
      } as LeaveRequest);

      // Act
      const result = await leaveRequestService.processLeaveRequest(leaveRequest);

      // Assert
      expect(result).toBe(true);
      expect(mockLeaveRequestRepo.updateStatus).toHaveBeenCalledWith(
        1,
        LeaveRequestStatus.PENDING_APPROVAL
      );
    });

    it('should calculate duration correctly including both start and end dates', async () => {
      // Arrange
      const leaveRequest = {
        id: 1,
        employeeId: 1,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-01'), // Same day = 1 day
        status: LeaveRequestStatus.PENDING,
        createdAt: new Date(),
      } as LeaveRequest;

      mockLeaveRequestRepo.updateStatus.mockResolvedValue({
        ...leaveRequest,
        status: LeaveRequestStatus.APPROVED,
      } as LeaveRequest);

      // Act
      const result = await leaveRequestService.processLeaveRequest(leaveRequest);

      // Assert
      expect(result).toBe(true);
      expect(mockLeaveRequestRepo.updateStatus).toHaveBeenCalledWith(
        1,
        LeaveRequestStatus.APPROVED
      );
    });
  });

  describe('Validation rules', () => {
    it('should prevent overlapping leave requests', async () => {
      // Arrange
      const employee = { id: 1, name: 'John Doe', email: 'john@test.com' } as Employee;
      const existingLeave = { id: 1, employeeId: 1 } as LeaveRequest;

      mockEmployeeRepo.findById.mockResolvedValue(employee);
      mockLeaveRequestRepo.findPendingByEmployeeAndDateRange.mockResolvedValue(existingLeave);

      // Act
      const result = await leaveRequestService.createLeaveRequest(
        1,
        new Date('2024-01-01'),
        new Date('2024-01-05')
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toContain('already has a pending leave request');
    });

    it('should validate start date is before end date', async () => {
      // Act
      const result = await leaveRequestService.createLeaveRequest(
        1,
        new Date('2024-01-05'), // Start after end
        new Date('2024-01-01')
      );

      // Assert
      expect(result.success).toBe(false);
      expect(result.message).toContain('Start date must be before end date');
    });
  });
});