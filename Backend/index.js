require('dotenv').config();
const http = require('http');
const dbConnect = require('./config/database');
const { createApp } = require('./app');
const { initSocket } = require('./socket');
const { startDeadlineScheduler } = require('./services/deadlineScheduler');

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    await dbConnect();
    const { app, corsOrigins } = createApp();
    const server = http.createServer(app);
    initSocket(server, corsOrigins);

    server.listen(PORT, () => {
      console.log(`Server Started At Port No. ${PORT}`);
      startDeadlineScheduler().catch((err) => {
        console.error('Deadline scheduler initialization error:', err.message);
      });
    });
  } catch (error) {
    console.error('Unable to start backend:', error.message);
    process.exitCode = 1;
  }
};

startServer();
