import { Router } from 'express';
import { DepartmentController } from '../controllers/departmentController';
import { EmployeeController } from '../controllers/employeeController';
import { LeaveRequestController } from '../controllers/leaveRequestController';
import { validateRequest } from '../middleware/validation';
import { departmentSchema, employeeSchema, leaveRequestSchema } from '../middleware/validationSchema';


const router = Router();
const departmentController = new DepartmentController();
const employeeController = new EmployeeController();
const leaveRequestController = new LeaveRequestController();

// Department routes
router.post('/departments',validateRequest(departmentSchema), departmentController.createDepartment);
router.get('/departments/:id/employees', departmentController.getDepartmentEmployees);

// Employee routes
router.post('/employees',  validateRequest(employeeSchema), employeeController.createEmployee);
router.get('/employees/:id', employeeController.getEmployee);

// Leave request routes
router.post('/leave-requests',validateRequest(leaveRequestSchema),  leaveRequestController.createLeaveRequest);

// Health check endpoints
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

router.get('/queue-health', async (req, res) => {
  try {
    const { SimpleQueueService } = await import('../config/queue');
    const queueService = new SimpleQueueService();
    
    // Try to initialize to test connection
    await queueService.initialize();
    
    res.status(200).json({
      success: true,
      message: 'Queue connection is healthy',
      timestamp: new Date().toISOString(),
    });

    // Close the test connection
    await queueService.close();
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Queue connection failed',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// Database health check
router.get('/db-health', async (req, res) => {
  try {
    const { AppDataSource } = await import('../config/database');
    
    if (AppDataSource.isInitialized) {
      // Test query
      await AppDataSource.query('SELECT 1');
      
      res.status(200).json({
        success: true,
        message: 'Database connection is healthy',
        timestamp: new Date().toISOString(),
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Database not initialized',
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// System info endpoint
router.get('/system-info', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: 'Workforce Management System',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
      features: [
        'Department Management',
        'Employee Management',
        'Leave Request Processing',
        'RabbitMQ Integration',
        'Auto-approval for short leaves',
        'Health Monitoring'
      ]
    }
  });
});

// 404 handler for undefined routes
router.use('/', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

export default router;