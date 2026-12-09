const mongoose = require('mongoose');
const attachmentSchema = new mongoose.Schema({
  originalName: String, filename: String, path: String, mimetype: String, size: Number
}, { timestamps: true });
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, minlength: 3, maxlength: 120, trim: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['To do', 'Doing', 'Done'], default: 'To do' },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
  dueDate: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  attachments: [attachmentSchema]
}, { timestamps: true });
module.exports = mongoose.model('Task', taskSchema);
