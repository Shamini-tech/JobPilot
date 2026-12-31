import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Set MONGODB_URI and JWT_SECRET in server/.env (see server/.env.example).');
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI);
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}
createApp().listen(PORT, () => console.log(`JobPilot API running on http://localhost:${PORT}`));
