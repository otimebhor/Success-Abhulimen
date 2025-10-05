
process.env.NODE_ENV = 'test';

// Load test environment variables
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.test' });