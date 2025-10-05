# Workforce Management System

A scalable Node.js backend system for managing employees, departments, and leave requests with RabbitMQ integration for asynchronous processing.

## 🚀 Features

- **Department Management**: Create and manage departments
- **Employee Management**: Employee CRUD operations with department association
- **Leave Request System**: Automated leave request processing with business rules
- **Message Queue**: RabbitMQ integration for asynchronous processing
- **Auto-Approval**: Automatic approval for short leaves (≤ 2 days)
- **Scalable Architecture**: Repository pattern, service layer, and clean separation of concerns
- **Health Monitoring**: Comprehensive health check endpoints
- **Testing**: Unit, integration, and queue tests with Jest
- **Rate Limiting**: Protection against excessive requests
- **Error Handling**: Comprehensive error management with consistent responses
- **Database Migrations**: TypeORM migrations for schema management
- **Docker Support**: Containerized development and deployment

## 🛠 Tech Stack

- **Runtime**: Node.js (>=16)
- **Framework**: Express.js
- **Database**: MySQL with TypeORM
- **Message Queue**: RabbitMQ
- **Testing**: Jest + Supertest
- **Containerization**: Docker + Docker Compose
- **Language**: TypeScript

## 📋 Prerequisites

- Node.js (>=16)
- MySQL (8.0+)
- RabbitMQ (3.8+)
- Or use Docker (recommended)

## 🏁 Quick Start

1. **Clone the repository**:
```
git clone <repository-url>
cd "Workforce Management System"
``` 

2. **Install Packages and dependencies**:
```
npm install
```

3. **Setup environment configuration:**:
```
cp .env.example .env
```
4. **Start all services with Docker**:
```
docker-compose up -d
```


5. **Start all services with Docker**:
```
npm run migration:run
```
6. **Start the application**:
```
npm run dev
```

The application will be available at http://localhost:3000







## 🧪 Testing
### Running Tests
```
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage

# Run specific test file
npm test -- LeaveRequestService.test.ts

```


## API Documentation

### Create Department

```
POST {{baseUrl}}/api/departments
```

Request Body:
```
{
  "name": "Engineering"
}
```

Response:
```
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Engineering",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "message": "Department created successfully"
}
```


### Get Department Employees

```
GET {{baseUrl}}/api/departments/1/employees?page=1&limit=5
```

Response:
```
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@company.com",
      "departmentId": 1,
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    {
      "id": 2,
      "name": "Jane Smith",
      "email": "jane.smith@company.com",
      "departmentId": 1,
      "createdAt": "2024-01-15T10:31:00.000Z"
    }
  ],
  "message": "Employees retrieved successfully",
  "pagination": {
    "page": 1,
    "limit": 5,
    "total": 25,
    "totalPages": 5
  }
}
```

### Create Employee

```
POST {{baseUrl}}/api/employees
```

Request Body:
```
{
  "name": "John Doe",
  "email": "john.doe@company.com",
  "departmentId": 1
}
```

Response:
```
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@company.com",
    "departmentId": 1,
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "message": "Employee created successfully"
}
```


### Get Employee with Leave History

```
GET {{baseUrl}}/api/employees?;id
```

Example Request:
```
GET {{baseUrl}}/api/employees/1
```
Response:
```
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@company.com",
    "departmentId": 1,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "department": {
      "id": 1,
      "name": "Engineering",
      "createdAt": "2024-01-15T09:00:00.000Z"
    },
    "leaveRequests": [
      {
        "id": 1,
        "employeeId": 1,
        "startDate": "2024-02-01",
        "endDate": "2024-02-02",
        "status": "APPROVED",
        "createdAt": "2024-01-15T11:00:00.000Z"
      },
      {
        "id": 2,
        "employeeId": 1,
        "startDate": "2024-03-01",
        "endDate": "2024-03-05",
        "status": "PENDING_APPROVAL",
        "createdAt": "2024-01-15T12:00:00.000Z"
      }
    ]
  },
  "message": "Employee retrieved successfully"
}
```
### Create Leave Request

```
POST {{baseUrl}}/api/leave-request
```

Request Body:
```
{
  "employeeId": 1,
  "startDate": "2025-10-10",
  "endDate": "2025-10-11"
}
```

Response:
```
{
  "success": true,
  "data": {
    "id": 1,
    "employeeId": 1,
    "employeeId": 1,
  "startDate": "2025-10-10",
  "endDate": "2025-10-11"
    "status": "APPROVED",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "message": "Leave request created and queued for processing"
}
```