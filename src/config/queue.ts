import amqplib from 'amqplib';
import * as dotenv from 'dotenv';

dotenv.config();

export class SimpleQueueService {
  private connection: any = null;
  private channel: any = null;

  async initialize() {
    try {
      this.connection = await amqplib.connect(
        process.env.RABBITMQ_URL || 'amqp://localhost:5672'
      );
      
      this.channel = await this.connection.createChannel();
      
      // Setup queues
      await this.channel.assertExchange('leave.dlx', 'direct', { durable: true });
      await this.channel.assertQueue('leave.requests.dlq', { durable: true });
      await this.channel.bindQueue('leave.requests.dlq', 'leave.dlx', 'leave.requests');
      
      await this.channel.assertQueue('leave.requests', {
        durable: true,
        arguments: {
          'x-dead-letter-exchange': 'leave.dlx',
          'x-dead-letter-routing-key': 'leave.requests'
        }
      });

      console.log('RabbitMQ initialized successfully');
      return true;
    } catch (error) {
      console.error('Failed to initialize RabbitMQ:', error);
      throw error;
    }
  }

  async publishLeaveRequest(leaveRequest: any): Promise<boolean> {
    if (!this.channel) {
      await this.initialize();
    }

    try {
      const message = {
        id: leaveRequest.id,
        employeeId: leaveRequest.employeeId,
        startDate: leaveRequest.startDate.toISOString().split('T')[0],
        endDate: leaveRequest.endDate.toISOString().split('T')[0],
        status: leaveRequest.status,
        createdAt: leaveRequest.createdAt.toISOString(),
      };

      const success = this.channel.sendToQueue(
        'leave.requests',
        Buffer.from(JSON.stringify(message)),
        { 
          persistent: true,
          headers: { 'x-retry-count': 0 }
        }
      );

      console.log(`Leave request ${leaveRequest.id} published: ${success}`);
      return success;
    } catch (error) {
      console.error('Failed to publish message:', error);
      return false;
    }
  }

  async startConsumer(processor: (message: any) => Promise<boolean>) {
    if (!this.channel) {
      await this.initialize();
    }

    await this.channel.prefetch(1);
    
    this.channel.consume('leave.requests', async (msg: any) => {
      if (!msg) return;

      try {
        const message = JSON.parse(msg.content.toString());
        console.log(`Processing leave request ${message.id}`);
        
        const success = await processor(message);
        
        if (success) {
          this.channel.ack(msg);
          console.log(`Processed leave request ${message.id}`);
        } else {
          // Handle retry logic
          const retryCount = msg.properties.headers?.['x-retry-count'] || 0;
          
          if (retryCount < 3) {
            console.log(`Retrying message ${message.id} (attempt ${retryCount + 1})`);
            setTimeout(() => {
              this.channel.nack(msg, false, true);
            }, Math.pow(2, retryCount) * 1000);
          } else {
            console.log(`Max retries exceeded for ${message.id}, sending to DLQ`);
            this.channel.nack(msg, false, false);
          }
        }
      } catch (error) {
        console.error(`Error processing message:`, error);
        this.channel.nack(msg, false, false);
      }
    });

    console.log('Leave request consumer started');
  }

  async close() {
    try {
      if (this.channel) await this.channel.close();
      if (this.connection) await this.connection.close();
      console.log('RabbitMQ connection closed');
    } catch (error) {
      console.error('Error closing RabbitMQ:', error);
    }
  }
}