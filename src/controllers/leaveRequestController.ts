import { Request, Response } from 'express';
import { LeaveRequestService } from '../services/leaveRequestService';

export class LeaveRequestController {
  private leaveRequestService: LeaveRequestService;

  constructor() {
    this.leaveRequestService = new LeaveRequestService();
  }

  createLeaveRequest = async (req: Request, res: Response): Promise<void> => {
    try {
      const { employeeId, startDate, endDate } = req.body;

      if (!employeeId || !startDate || !endDate) {
        res.status(400).json({
          success: false,
          message: 'employeeId, startDate, and endDate are required',
        });
        return;
      }

      const result = await this.leaveRequestService.createLeaveRequest(
        employeeId,
        new Date(startDate),
        new Date(endDate)
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
}