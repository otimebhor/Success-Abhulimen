import { AppDataSource } from "../../config/database";
import { SimpleQueueService } from "../../config/queue";
import { Department } from "../../entities/department";
import { Employee } from "../../entities/employee";
import { LeaveRequest, LeaveRequestStatus } from "../../entities/leaveRequest";
import { LeaveRequestService } from "../../services/leaveRequestService";


// Mock RabbitMQ
jest.mock('../../config/queue');

describe('Queue Integration Tests', () => {
  let leaveRequestService: LeaveRequestService;
  let mockQueueService: jest.Mocked<SimpleQueueService>;

  beforeAll(async () => {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
  });

  beforeEach(() => {
    mockQueueService = new SimpleQueueService() as jest.Mocked<SimpleQueueService>;
    leaveRequestService = new LeaveRequestService();
    (leaveRequestService as any).queueService = mockQueueService;
  });

  it('should publish leave request to queue when created', async () => {
    // Arrange
    const employee = await AppDataSource.getRepository(Employee).save({
      name: 'Queue Test Employee',
      email: 'queue.test@test.com',
      departmentId: (await AppDataSource.getRepository(Department).save({ name: 'Queue Dept' })).id,
    });

    mockQueueService.publishLeaveRequest.mockResolvedValue(true);

    // Act
    const result = await leaveRequestService.createLeaveRequest(
      employee.id,
      new Date('2024-03-01'),
      new Date('2024-03-02')
    );

    // Assert
    expect(result.success).toBe(true);
    expect(mockQueueService.publishLeaveRequest).toHaveBeenCalled();
  });

  it('should process leave request from queue message', async () => {
    // Arrange
    const leaveRequest = await AppDataSource.getRepository(LeaveRequest).save({
      employeeId: (await AppDataSource.getRepository(Employee).save({
        name: 'Process Test',
        email: 'process.test@test.com',
        departmentId: (await AppDataSource.getRepository(Department).save({ name: 'Process Dept' })).id,
      })).id,
      startDate: new Date('2024-03-01'),
      endDate: new Date('2024-03-01'), // 1 day - should auto-approve
      status: LeaveRequestStatus.PENDING,
    });

    const queueMessage = {
      id: leaveRequest.id,
      employeeId: leaveRequest.employeeId,
      startDate: leaveRequest.startDate.toISOString().split('T')[0],
      endDate: leaveRequest.endDate.toISOString().split('T')[0],
      status: leaveRequest.status,
      createdAt: leaveRequest.createdAt.toISOString(),
    };

    // Act
    const result = await leaveRequestService.processLeaveRequest(leaveRequest);

    // Assert
    expect(result).toBe(true);
    
    // Verify the status was updated
    const updatedRequest = await AppDataSource.getRepository(LeaveRequest).findOne({
      where: { id: leaveRequest.id },
    });
    
    expect(updatedRequest?.status).toBe(LeaveRequestStatus.APPROVED);
  });

  it('should handle queue publishing failures gracefully', async () => {
    // Arrange
    const employee = await AppDataSource.getRepository(Employee).save({
      name: 'Fail Test Employee',
      email: 'fail.test@test.com',
      departmentId: (await AppDataSource.getRepository(Department).save({ name: 'Fail Dept' })).id,
    });

    mockQueueService.publishLeaveRequest.mockResolvedValue(false);

    // Act
    const result = await leaveRequestService.createLeaveRequest(
      employee.id,
      new Date('2024-03-01'),
      new Date('2024-03-02')
    );

    // Assert
    expect(result.success).toBe(true); // Should still succeed with fallback processing
  });
});