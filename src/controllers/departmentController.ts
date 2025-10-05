import { Request, Response } from 'express';
import { DepartmentService } from '../services/departmentService';

export class DepartmentController {
  private departmentService: DepartmentService;

  constructor() {
    this.departmentService = new DepartmentService();
  }

  createDepartment = async (req: Request, res: Response)=> {
    try {
      const { name } = req.body;

      if (!name) {
        res.status(400).json({
          success: false,
          message: 'Department name is required',
        });
        return;
      }

      const result = await this.departmentService.createDepartment(name);
      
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

  getDepartmentEmployees = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
console.log('ID', id)
      const result = await this.departmentService.getDepartmentEmployees(
        parseInt(id),
        page,
        limit
      );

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