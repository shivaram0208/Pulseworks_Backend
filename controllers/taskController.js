const fs = require('fs');
const path = require('path');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const log = (actor, task, message) => Activity.create({ actor, task, message }).catch(console.error);
exports.list = async (req, res, next) => { try {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  const tasks = await Task.find(filter).populate('createdBy', 'name email').sort({ updatedAt: -1 });
  const activities = await Activity.find().populate('actor', 'name').populate('task', 'title').sort({ createdAt: -1 }).limit(12);
  res.json({ tasks, activities });
} catch(e) { next(e); } };
exports.create = async (req, res, next) => { try {
  const { title, description, status, priority, dueDate } = req.body;
  if (typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 120) return res.status(400).json({ message: 'Title must be 3-120 characters' });
  const task = await Task.create({ title: title.trim(), description, status, priority, dueDate: dueDate || null, createdBy: req.user._id });
  await log(req.user._id, task._id, `created “${task.title}”`);
  res.status(201).json({ task });
} catch(e) { next(e); } };
exports.get = async (req, res, next) => { try { const task = await Task.findById(req.params.id).populate('createdBy', 'name email'); if (!task) return res.status(404).json({ message: 'Task not found' }); res.json({ task }); } catch(e) { next(e); } };
exports.update = async (req, res, next) => { try {
  const allowed = ['title', 'description', 'status', 'priority', 'dueDate']; const patch = {};
  for (const key of allowed) if (req.body[key] !== undefined) patch[key] = req.body[key];
  if (patch.title !== undefined && (typeof patch.title !== 'string' || patch.title.trim().length < 3 || patch.title.trim().length > 120)) return res.status(400).json({ message: 'Title must be 3-120 characters' });
  const task = await Task.findByIdAndUpdate(req.params.id, patch, { new: true, runValidators: true });
  if (!task) return res.status(404).json({ message: 'Task not found' });
  await log(req.user._id, task._id, `updated “${task.title}”`); res.json({ task });
} catch(e) { next(e); } };
exports.remove = async (req, res, next) => { try { const task = await Task.findById(req.params.id); if (!task) return res.status(404).json({ message: 'Task not found' }); task.attachments.forEach(a => { if (a.path && fs.existsSync(a.path)) fs.unlinkSync(a.path); }); await task.deleteOne(); await log(req.user._id, null, `deleted “${task.title}”`); res.json({ message: 'Task deleted' }); } catch(e) { next(e); } };
exports.upload = async (req, res, next) => { try { if (!req.file) return res.status(400).json({ message: 'Choose a PNG or JPG image (max 5 MB)' }); const task = await Task.findById(req.params.id); if (!task) { fs.unlinkSync(req.file.path); return res.status(404).json({ message: 'Task not found' }); } task.attachments.push({ originalName: req.file.originalname, filename: req.file.filename, path: req.file.path, mimetype: req.file.mimetype, size: req.file.size }); await task.save(); await log(req.user._id, task._id, `attached ${req.file.originalname}`); res.status(201).json({ task }); } catch(e) { next(e); } };
exports.removeAttachment = async (req, res, next) => { try { const task = await Task.findById(req.params.id); if (!task) return res.status(404).json({ message: 'Task not found' }); const file = task.attachments.id(req.params.attachmentId); if (!file) return res.status(404).json({ message: 'Attachment not found' }); if (fs.existsSync(file.path)) fs.unlinkSync(file.path); file.deleteOne(); await task.save(); res.json({ task }); } catch(e) { next(e); } };
exports.summarise = async (req, res, next) => { try { const task = await Task.findById(req.params.id); if (!task) return res.status(404).json({ message: 'Task not found' }); const summary = `${task.title}: ${task.description || 'No description provided.'} Current status is ${task.status} with ${task.priority.toLowerCase()} priority. ${task.attachments.length} attachment(s) are available.`; res.json({ summary, mode: 'local-demo' }); } catch(e) { next(e); } };
exports.ask = async (req, res, next) => { try { const task = await Task.findById(req.params.id); if (!task) return res.status(404).json({ message: 'Task not found' }); const question = (req.body.question || '').trim(); if (!question) return res.status(400).json({ message: 'Enter a question' }); const names = task.attachments.map(a => a.originalName); res.json({ answer: `This local demo can answer from the task context. “${task.title}” is ${task.status.toLowerCase()} with ${task.priority.toLowerCase()} priority. Description: ${task.description || 'No description available.'}${names.length ? ` Available documents: ${names.join(', ')}.` : ' No documents are attached yet.'}`, sources: names, mode: 'local-demo' }); } catch(e) { next(e); } };
