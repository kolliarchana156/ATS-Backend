const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const fs = require('fs');
const path = require('path');

// Connect to the Redis container
const connection = new IORedis(process.env.QUEUE_URL, {
  maxRetriesPerRequest: null
});

const LOG_FILE_PATH = path.join(__dirname, '../mock_emails.log');

console.log('Worker process booted and waiting for jobs on [email-queue]...');

// Initialize the Worker to consume jobs from 'email-queue'
const worker = new Worker('email-queue', async job => {
  const { to, subject, body } = job.data;
  
  // Simulate network delay for sending an email (e.g., 1-2 seconds)
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Construct the structured JSON log payload
  const logEntry = {
    timestamp: new Date().toISOString(),
    to: to,
    subject: subject,
    body: body || "Thank you for your application/update. This is an automated message."
  };

  // Append the single-line JSON string to the log file
  fs.appendFileSync(LOG_FILE_PATH, JSON.stringify(logEntry) + '\n');
  
}, { connection });

// Listeners for visibility
worker.on('completed', job => {
  console.log(`[SUCCESS] Processed email job ${job.id} to ${job.data.to}`);
});

worker.on('failed', (job, err) => {
  console.error(`[FAILED] Email job ${job.id} failed: ${err.message}`);
});