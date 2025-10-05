import { SimpleQueueService } from "../config/queue";
import { LeaveRequest } from "../entities/leaveRequest";

export class QueueService {
  private queue: SimpleQueueService;

  constructor() {
    this.queue = new SimpleQueueService();
  }

  async publishLeaveRequest(leaveRequest: LeaveRequest): Promise<boolean> {
    return this.queue.publishLeaveRequest(leaveRequest);
  }

  async startConsumer(processor: (message: any) => Promise<boolean>) {
    return this.queue.startConsumer(processor);
  }

  async close() {
    return this.queue.close();
  }
}