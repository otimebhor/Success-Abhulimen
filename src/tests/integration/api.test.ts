
import request from 'supertest';
import App from '../../app';
import { AppDataSource } from '../../config/database';

describe('API Integration Tests', () => {
  let app: App;
  let server: any;

  beforeAll(async () => {
    // Database is already initialized in global setup
    // Just create the app instance without re-initializing database
    app = new App();
    server = app.app;
    
  });

  afterAll(async () => {

    await app.close();
  });

  describe('Health Check API', () => {
    it('GET /api/health - should return healthy status', async () => {
      const response = await request(server)
        .get('/api/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('healthy');
    });
  });

  describe('Department API', () => {
    it('POST /api/departments - should create a department', async () => {
      const response = await request(server)
        .post('/api/departments')
        .send({ name: 'Test Department' })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Test Department');
      expect(response.body.data.id).toBeDefined();
    });

    it('POST /api/departments - should return error for invalid data', async () => {
      const response = await request(server)
        .post('/api/departments')
        .send({ name: '' })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Employee API', () => {
    let departmentId: number;

    beforeEach(async () => {
      // Create a department for each test
      const departmentRepo = AppDataSource.getRepository('Department');
      const department = await departmentRepo.save({ name: 'HR Department' });
      departmentId = department.id;
    });

    it('POST /api/employees - should create an employee', async () => {
      const response = await request(server)
        .post('/api/employees')
        .send({
          name: 'John Doe',
          email: 'john.doe@test.com',
          departmentId: departmentId,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('John Doe');
      expect(response.body.data.email).toBe('john.doe@test.com');
    });

    it('POST /api/employees - should return error for duplicate email', async () => {
      // Create first employee
      await request(server)
        .post('/api/employees')
        .send({
          name: 'John Doe',
          email: 'john.doe@test.com',
          departmentId: departmentId,
        });

      // Try to create second employee with same email
      const response = await request(server)
        .post('/api/employees')
        .send({
          name: 'Jane Doe',
          email: 'john.doe@test.com', // Same email
          departmentId: departmentId,
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('GET /api/employees/:id - should get employee with leave history', async () => {
      // First create an employee
      const employeeRepo = AppDataSource.getRepository('Employee');
      const employee = await employeeRepo.save({
        name: 'Test Employee',
        email: 'test.employee@test.com',
        departmentId: departmentId,
      });

      const response = await request(server)
        .get(`/api/employees/${employee.id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(employee.id);
      expect(response.body.data.leaveRequests).toEqual([]);
    });
  });

  describe('Leave Request API', () => {
    let employeeId: number;

    beforeEach(async () => {
      // Create department and employee for each test
      const departmentRepo = AppDataSource.getRepository('Department');
      const department = await departmentRepo.save({ name: 'Tech Department' });

      const employeeRepo = AppDataSource.getRepository('Employee');
      const employee = await employeeRepo.save({
        name: 'Leave Test Employee',
        email: `leave.test.${Date.now()}@test.com`, // Unique email
        departmentId: department.id,
      });
      employeeId = employee.id;
    });

    it('POST /api/leave-requests - should create a leave request', async () => {
          const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() + 1);
  
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + 2); 

      const response = await request(server)
        .post('/api/leave-requests')
        .send({
          employeeId: employeeId,
          startDate: startDate,
          endDate: endDate,
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.employeeId).toBe(employeeId);
      expect(response.body.data.status).toBeDefined();
    });

    it('POST /api/leave-requests - should validate date format', async () => {
      const response = await request(server)
        .post('/api/leave-requests')
        .send({
          employeeId: employeeId,
          startDate: 'invalid-date',
          endDate: '2024-02-02',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('System Info API', () => {
    it('GET /api/system-info - should return system information', async () => {
      const response = await request(server)
        .get('/api/system-info')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.service).toBe('Workforce Management System');
    });
  });
});