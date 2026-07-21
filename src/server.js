const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

// Import our routes
const authRoutes = require('./routes/auth');
const jobsRoutes = require('./routes/jobs'); 
const applicationsRoutes = require('./routes/applications'); 

app.use(express.json());

// Mount the routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes); 
app.use('/api', applicationsRoutes); 

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'API is running' });
});

app.listen(PORT, () => {
  console.log(`API Server listening on port ${PORT}`);
});