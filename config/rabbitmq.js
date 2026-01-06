const aqmp = require("amqplib");
require("dotenv").config()

let channel;

const connectRabbitMq = async () => {
    try {
        const connection = await aqmp.connect('amqp://localhost');
    channel = await connection.createChannel();
    await channel.assertQueue('notifications')
    console.log("----------------connected to RabbitMq---------------")
    } catch (error) {
        console.log('error connecting RMQ :', error)
    }
};

const getChannel = () => channel;

module.exports = { connectRabbitMq, getChannel };