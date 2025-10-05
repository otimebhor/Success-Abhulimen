import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import routes from './routes';
import { AppDataSource } from './config/database';
import { SimpleQueueService } from './config/queue';
import { LeaveRequestService } from './services/leaveRequestService';


class App {
  public app: express.Application;
  private queueService: SimpleQueueService;

  constructor() {
    this.app = express();
    this.queueService = new SimpleQueueService();
    this.config();
    this.setupRoutes();
  }

  private config(): void {
    // Security middleware
    this.app.use(helmet());
    
    // CORS configuration
    this.app.use(cors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }));

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: parseInt(process.env.RATE_LIMIT_MAX || '100'), // requests per window
      message: {
        success: false,
        message: 'Too many requests from this IP, please try again later.',
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
    this.app.use(limiter);

    // Request logging middleware
    this.app.use((req, res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
      next();
    });
  }

  private setupRoutes(): void {
    // API routes
    this.app.use('/api', routes);

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.status(200).json({
        success: true,
        message: 'Workforce Management System API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
          departments: {
            'POST /api/departments': 'Create a department',
            'GET /api/departments/:id/employees': 'Get department employees (paginated)'
          },
          employees: {
            'POST /api/employees': 'Create an employee',
            'GET /api/employees/:id': 'Get employee with leave history'
          },
          leaveRequests: {
            'POST /api/leave-requests': 'Create a leave request'
          },
          health: {
            'GET /api/health': 'Service health check',
            'GET /api/queue-health': 'Queue health check',
            'GET /api/db-health': 'Database health check',
            'GET /api/system-info': 'System information'
          }
        }
      });
    });

    // 404 handler for undefined API routes
    this.app.use('/api/', (req, res) => {
      res.status(404).json({
        success: false,
        message: `API route ${req.method} ${req.originalUrl} not found`,
      });
    });

    // Global 404 handler
    this.app.use('/', (req, res) => {
      res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`,
      });
    });

    // Global error handler
    this.app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error('Global error handler:', error);
      
      // TypeORM duplicate entry error
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          message: 'Resource already exists',
        });
      }

      // Foreign key constraint error
      if (error.code === 'ER_NO_REFERENCED_ROW' || error.code === '23503') {
        return res.status(400).json({
          success: false,
          message: 'Referenced resource not found',
        });
      }

      // Database connection error
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        return res.status(503).json({
          success: false,
          message: 'Database service unavailable',
        });
      }

      // Validation errors
      if (error.name === 'ValidationError' || error.name === 'SyntaxError') {
        return res.status(400).json({
          success: false,
          message: 'Invalid request data',
        });
      }

      // Default server error
      res.status(500).json({
        success: false,
        message: process.env.NODE_ENV === 'production' 
          ? 'Internal server error' 
          : error.message,
      });
    });
  }

  private async setupQueueConsumer(): Promise<void> {
    try {
      await this.queueService.initialize();
      
      const leaveRequestService = new LeaveRequestService();

      // Track processed messages for idempotency
      const processedMessages = new Map<number, number>();
      const CLEANUP_INTERVAL = 60 * 60 * 1000; // Clean every hour

      // Clean up old processed messages
      setInterval(() => {
        const now = Date.now();
        for (const [messageId, timestamp] of processedMessages.entries()) {
          if (now - timestamp > CLEANUP_INTERVAL) {
            processedMessages.delete(messageId);
          }
        }
      }, CLEANUP_INTERVAL);

      await this.queueService.startConsumer(async (message) => {
        try {
          // Idempotency check
          if (processedMessages.has(message.id)) {
            console.log(`Message ${message.id} already processed, skipping`);
            return true;
          }

          // Convert message to LeaveRequest object
          const leaveRequest = {
            id: message.id,
            employeeId: message.employeeId,
            startDate: new Date(message.startDate),
            endDate: new Date(message.endDate),
            status: message.status,
            createdAt: new Date(message.createdAt),
          } as any;

          const success = await leaveRequestService.processLeaveRequest(leaveRequest);
          
          if (success) {
            // Mark as processed with current timestamp
            processedMessages.set(message.id, Date.now());
          }
          
          return success;
        } catch (error) {
          console.error(`Error processing leave request ${message.id}:`, error);
          return false;
        }
      });

      console.log('✅ Queue consumer started successfully');
    } catch (error) {
      console.error('❌ Failed to start queue consumer:', error);
      // Application can still run without queue functionality
    }
  }

// In src/app.ts - update the initialize method
public async initialize(): Promise<void> {
  try {
    // Only initialize database if not already initialized
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('✅ Database connection established');
    } else {
      console.log('✅ Using existing database connection');
    }

    // Don't run migrations in test environment
    if (process.env.NODE_ENV !== 'test') {
      await this.runMigrations();
    }
    
    // Initialize queue and start consumer (skipped in test env)
    if (process.env.NODE_ENV !== 'test') {
      await this.setupQueueConsumer();
    }

    console.log('✅ Application initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize application:', error);
    throw error;
  }
}

  private async runMigrations(): Promise<void> {
    try {
      // In production, you might want to run migrations separately
      if (process.env.RUN_MIGRATIONS === 'true') {
        console.log('Running database migrations...');
        // You can add migration logic here if needed
      }
    } catch (error) {
      console.error('Migration error:', error);
      throw error;
    }
  }

  public async close(): Promise<void> {
    try {
      await this.queueService.close();
      console.log('✅ Queue service closed');
      
      if (AppDataSource.isInitialized) {
        await AppDataSource.destroy();
        console.log('✅ Database connection closed');
      }
    } catch (error) {
      console.error('Error closing application:', error);
    }
  }
}

export default App;