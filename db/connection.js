const mongoose = require('mongoose');

const connectionString = process.env.DATABASE;

if (!connectionString) {
  console.error('❌ DATABASE env variable is missing in .env file!');
  process.exit(1);
}

mongoose.connect(connectionString, {
  serverSelectionTimeoutMS: 8000, // Fail fast after 8s if DB unreachable
  appName: 'CollegeSwapKerala'
})
  .then(() => {
    console.log('✅ MongoDB connected successfully — CollegeSwap database is live!');
    console.log(`   URI: ${connectionString.replace(/:([^@]+)@/, ':****@')}`); // hide password in logs
  })
  .catch((err) => {
    console.error('❌ MongoDB connection FAILED!');
    console.error('   Reason:', err.message);
    console.error('   Fix: Check your DATABASE string in server/.env');
    process.exit(1); // Stop server immediately — no point running without DB
  });

// Handle connection drops after initial connect
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('✅ MongoDB reconnected successfully.');
});
