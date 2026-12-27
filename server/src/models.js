import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const serviceRef = { type: Schema.Types.ObjectId, ref: 'Service', required: true };
const text = { type: String, required: true, trim: true, maxlength: 100 };

export const Service = model('Service', new Schema({ name: { ...text, unique: true } }));

export const Deployment = model('Deployment', new Schema({
  service: serviceRef,
  version: text,
  deployedAt: { type: Date, default: Date.now },
}));

export const Incident = model('Incident', new Schema({
  service: serviceRef,
  title: text,
  severity: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  status: { type: String, enum: ['open', 'investigating', 'resolved'], default: 'open' },
  startedAt: { type: Date, default: Date.now },
  resolvedAt: Date,
}));