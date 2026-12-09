// Creates (or promotes) the admin account and adds sample tasks to an empty database.
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('../config/env'); // loads .env first
const connectDb = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');

(async () => {
  const email = (process.env.ADMIN_EMAIL || 'admin@pulseworks.dev').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8) throw new Error('Set ADMIN_PASSWORD (8+ characters) in server/.env');
  await connectDb();
  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({ name: 'Workspace Admin', email, role: 'admin', passwordHash: await bcrypt.hash(password, 12) });
    console.log(`Created admin ${email}`);
  } else {
    admin.role = 'admin';
    await admin.save();
    console.log(`${email} is an admin (password unchanged)`);
  }
  if ((await Task.countDocuments({})) === 0) {
    const day = (n) => new Date(Date.now() + n * 86400000);
    const rows = [
      ['Design the login screen', 'Centered card with an error banner. Link to the signup page.', 'done', 'medium', 2],
      ['Build the task API', 'Create REST endpoints for tasks. Validate title length on the server.', 'doing', 'high', 4],
      ['Add attachment uploads', 'Accept PNG and JPG images up to 5 MB. Support drag and drop.', 'todo', 'urgent', 6],
      ['Write the project README', 'Explain setup, environment variables and testing.', 'todo', 'low', 10],
    ];
    for (const [title, description, status, priority, due] of rows) {
      await Task.create({ title, description, status, priority, dueDate: day(due), createdBy: admin._id });
    }
    console.log('Added sample tasks');
  }
})()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
