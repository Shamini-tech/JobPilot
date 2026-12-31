import mongoose from 'mongoose';

export const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: String,
  googleId: String,
  resume: { type: String, default: '', maxlength: 20000 },
}, { timestamps: true });

const jobSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  company: { type: String, required: true, trim: true, maxlength: 120 },
  role: { type: String, required: true, trim: true, maxlength: 120 },
  link: { type: String, default: '', maxlength: 500 },
  description: { type: String, default: '', maxlength: 20000 },
  notes: { type: String, default: '', maxlength: 5000 },
  status: { type: String, enum: STATUSES, default: 'Saved' },
  match: { score: Number, matched: [String], missing: [String], method: String },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
export const Job = mongoose.model('Job', jobSchema);
