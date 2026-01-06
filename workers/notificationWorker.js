const amqp = require('amqplib');

const RABBITMQ_URL = "amqp://guest:guest@rabbitmq:5672"

async function consumeNotifications() {
  const connection = await amqp.connect('amqp://localhost');
  const channel = await connection.createChannel();

  const queue = 'notifications_queue';
  await channel.assertQueue(queue, { durable: true });

  console.log('📥 Waiting for notification messages...');

  channel.consume(queue, async (msg) => {
    if (msg !== null) {
      const notification = JSON.parse(msg.content.toString());
      console.log('🔔 Processing notification:', notification);

      // You can now:
      // 1. Save notification in DB
      // 2. Send it to frontend via WebSocket (e.g., with socket.io)
      // 3. Or trigger email/push notification

      channel.ack(msg);
    }
  });
}

consumeNotifications().catch(console.error);
