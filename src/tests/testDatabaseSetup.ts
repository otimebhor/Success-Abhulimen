import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { Employee } from '../entities/employee';
import { LeaveRequest } from '../entities/leaveRequest';
import { Department } from '../entities/department';

// Load test environment
dotenv.config({ path: '.env.test' });

const testDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: 'mysql', // Connect to default database to create test DB
});

export async function setupTestDatabase() {
  try {
    // Connect to MySQL
    await testDataSource.initialize();
    
    const testDbName = process.env.DB_NAME || 'workforce_test';
    
    // Drop and recreate test database
    await testDataSource.query(`DROP DATABASE IF EXISTS ${testDbName}`);
    await testDataSource.query(`CREATE DATABASE ${testDbName}`);
    
    console.log(`✅ Test database '${testDbName}' created successfully`);
    
    await testDataSource.destroy();
    
    // Now initialize the actual test database with entities
    const mainDataSource = new DataSource({
      type: 'mysql',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      username: process.env.DB_USERNAME || 'root',
      password: process.env.DB_PASSWORD || 'password',
      database: testDbName,
      synchronize: true, // This will create tables
      logging: false,
      entities: [Department, Employee, LeaveRequest],
    });
    
    await mainDataSource.initialize();
    console.log(`✅ Test database tables created successfully`);
    await mainDataSource.destroy();
    
  } catch (error) {
    console.error('❌ Failed to setup test database:', error);
    throw error;
  }
}

export async function teardownTestDatabase() {
  try {
    await testDataSource.initialize();
    
    const testDbName = process.env.DB_NAME || 'workforce_test';
    
    // Drop test database
    await testDataSource.query(`DROP DATABASE IF EXISTS ${testDbName}`);
    
    console.log(`✅ Test database '${testDbName}' dropped successfully`);
    
    await testDataSource.destroy();
  } catch (error) {
    console.error('❌ Failed to teardown test database:', error);
    throw error;
  }
}