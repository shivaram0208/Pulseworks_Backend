const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
  message: { type: String, required: true }
}, { timestamps: true });
module.exports = mongoose.model('Activity', schema);
