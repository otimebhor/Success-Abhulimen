import { DataSource } from 'typeorm';

import * as dotenv from 'dotenv'
import { Department } from '../entities/department';
import { Employee } from '../entities/employee';
import { LeaveRequest } from '../entities/leaveRequest';
dotenv.config()

if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: '.env.test' });
} else {
  dotenv.config();
}

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'workforce_db',
  synchronize: false,
  logging: false,
  entities: [Employee, Department, LeaveRequest],
  migrations: ['migrations/*.ts'],
  subscribers: [],
});

AppDataSource.initialize().catch(console.error);
