const { Queue } = require('bullmq');
const IORedis = require('ioredis');

// Connect to the Redis container using our environment variable
const connection = new IORedis(process.env.QUEUE_URL, {
  maxRetriesPerRequest: null // Required by BullMQ
});

// Create the email queue
const emailQueue = new Queue('email-queue', { connection });

module.exports = { emailQueue, connection };