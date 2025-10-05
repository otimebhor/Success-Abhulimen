import { AppDataSource } from '../config/database';
import { setupTestDatabase, teardownTestDatabase } from './testDatabaseSetup';

let isDatabaseInitialized = false;

// Global test setup
beforeAll(async () => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  
  console.log('🔄 Setting up test environment...');
  
  // Setup test database (this creates DB and tables)
  await setupTestDatabase();
  
  // Initialize database connection only once
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    isDatabaseInitialized = true;
    console.log('✅ Database connection established for tests');
  }
}, 30000);

// Global test teardown
afterAll(async () => {
  // Close database connection only if we initialized it
  if (isDatabaseInitialized && AppDataSource.isInitialized) {
    await AppDataSource.destroy();
    console.log('✅ Database connection closed');
  }
  
}, 30000);

// Clean up data after each test
afterEach(async () => {
  if (AppDataSource.isInitialized) {
    const queryRunner = AppDataSource.createQueryRunner();
    
    try {
      await queryRunner.connect();
      
      // Check if tables exist before trying to clean them
      const tableCheck = await queryRunner.query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'workforce_test'}'
        AND TABLE_NAME IN ('leave_requests', 'employees', 'departments')
      `);
      
      const existingTables = tableCheck.map((row: any) => row.TABLE_NAME);
      
      if (existingTables.length > 0) {
        // Disable foreign key checks
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 0');
        
        // Clear tables in correct order (only if they exist)
        if (existingTables.includes('leave_requests')) {
          await queryRunner.query('DELETE FROM leave_requests');
        }
        if (existingTables.includes('employees')) {
          await queryRunner.query('DELETE FROM employees');
        }
        if (existingTables.includes('departments')) {
          await queryRunner.query('DELETE FROM departments');
        }
        
        // Reset auto-increment counters
        if (existingTables.includes('leave_requests')) {
          await queryRunner.query('ALTER TABLE leave_requests AUTO_INCREMENT = 1');
        }
        if (existingTables.includes('employees')) {
          await queryRunner.query('ALTER TABLE employees AUTO_INCREMENT = 1');
        }
        if (existingTables.includes('departments')) {
          await queryRunner.query('ALTER TABLE departments AUTO_INCREMENT = 1');
        }
        
        // Re-enable foreign key checks
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 1');
      }
    } catch (error) {
      console.error('Cleanup error:', error);
    } finally {
      await queryRunner.release();
    }
  }
});