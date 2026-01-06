// services/rabbitmqPublisher.js
const amqp = require('amqplib');

const RABBITMQ_URL = 'amqp://guest:guest@rabbitmq:5672' 

let channel;

const connectRabbitMQ = async () => {
  if (channel) return channel;
  const connection = await amqp.connect('amqp://localhost');
  channel = await connection.createChannel();
  await channel.assertQueue('notifications_queue', { durable: true });
  console.log("channel connected :", channel)
  return channel;
};

const publishNotification = async (notification) => {
  const channel = await connectRabbitMQ();
  channel.sendToQueue('notifications_queue', Buffer.from(JSON.stringify(notification)), {
    persistent: true,
  });
  console.log("📤 Notification event published:", notification);
};

module.exports = { publishNotification };
