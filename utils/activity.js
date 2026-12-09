const Activity = require('../models/Activity');

module.exports = (user, message, taskId) => Activity.create({ actorName: user.name, message, taskId });
