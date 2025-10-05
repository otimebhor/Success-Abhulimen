
import App from './app';

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const app = new App();

// Graceful shutdown handling
const gracefulShutdown = async (signal: string) => {
  console.log(`\n📢 Received ${signal}. Starting graceful shutdown...`);
  
  try {
    await app.close();
    console.log('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
};

// Handle different shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGUSR2', () => gracefulShutdown('SIGUSR2')); // For nodemon

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
const startServer = async () => {
  try {
    await app.initialize();
    
    const server = app.app.listen(PORT as number, HOST, () => {
      console.log(`
🚀 Workforce Management System Server Started!
📍 Environment: ${process.env.NODE_ENV || 'development'}
📍 Server: http://${HOST}:${PORT}
📍 Health: http://${HOST}:${PORT}/api/health
📍 Database: ${process.env.DB_NAME || 'workforce_management'}
📍 RabbitMQ: ${process.env.RABBITMQ_URL || 'amqp://localhost:5672'}
⏰ Started at: ${new Date().toISOString()}
      `);
    });

    // Handle server errors
    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use`);
      } else {
        console.error('❌ Server error:', error);
      }
      process.exit(1);
    });

    return server;
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the application
startServer();