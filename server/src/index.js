import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Service, Deployment, Incident } from './models.js';

const app = express();
app.use(cors());
app.use(express.json());

// Passes errors from async routes to the error handler below
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

const requireService = async (id) => {
  if (!(await Service.exists({ _id: id }))) {
    throw Object.assign(new Error('Service not found'), { status: 404 });
  }
};

app.get('/api/services', wrap(async (req, res) => {
  res.json(await Service.find().sort('name'));
}));
app.post('/api/services', wrap(async (req, res) => {
  res.status(201).json(await Service.create({ name: req.body.name }));
}));

app.get('/api/deployments', wrap(async (req, res) => {
  res.json(await Deployment.find().populate('service').sort('-deployedAt'));
}));
app.post('/api/deployments', wrap(async (req, res) => {
  const { service, version, deployedAt } = req.body;
  await requireService(service);
  res.status(201).json(await Deployment.create({ service, version, deployedAt }));
}));

app.get('/api/incidents', wrap(async (req, res) => {
  const incidents = await Incident.find().populate('service').sort('-startedAt').lean();
  const result = await Promise.all(incidents.map(async (incident) => ({
    ...incident,
    // Deployments to the same service in the 24 hours before the incident
    possibleCauses: await Deployment.find({
      service: incident.service._id,
      deployedAt: {
        $gte: new Date(incident.startedAt.getTime() - 24 * 60 * 60 * 1000),
        $lte: incident.startedAt,
      },
    }).sort('-deployedAt'),
  })));
  res.json(result);
}));
app.post('/api/incidents', wrap(async (req, res) => {
  const { service, title, severity, startedAt } = req.body;
  await requireService(service);
  res.status(201).json(await Incident.create({ service, title, severity, startedAt }));
}));
app.patch('/api/incidents/:id', wrap(async (req, res) => {
      if (!['open', 'investigating', 'resolved'].includes(req.body.status)) {
    return res.status(400).json({ error: 'Status must be open, investigating or resolved' });
  }
  const incident = await Incident.findById(req.params.id);
  if (!incident) return res.status(404).json({ error: 'Incident not found' });
  incident.status = req.body.status;
  incident.resolvedAt = incident.status === 'resolved' ? incident.resolvedAt ?? new Date() : undefined;
  res.json(await incident.save());
}));

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'That name already exists' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

await mongoose.connect(process.env.MONGO_URI);
app.listen(5000, () => console.log('API running on http://localhost:5000'));