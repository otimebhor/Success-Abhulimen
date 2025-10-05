import { Request, Response } from 'express';
import { EmployeeService } from '../services/employeeService';

export class EmployeeController {
  private employeeService: EmployeeService;

  constructor() {
    this.employeeService = new EmployeeService();
  }

  createEmployee = async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, email, departmentId } = req.body;

      if (!name || !email || !departmentId) {
        res.status(400).json({
          success: false,
          message: 'Name, email, and departmentId are required',
        });
        return;
      }

      const result = await this.employeeService.createEmployee(name, email, departmentId);
      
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

  getEmployee = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const result = await this.employeeService.getEmployeeWithLeaveHistory(parseInt(id));

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
}