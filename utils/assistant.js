// Local, deterministic stand-in for an AI model (the spec allows simulation).
// No data leaves the server. Replace these two functions to call a real model.
const { STATUS_LABELS } = require('../config/constants');

const STOP = new Set('a an and are as at be by for from has have how in is it of on or that the this to was what when where which who why will with do does can i we you me my our about any there task tasks'.split(' '));
const words = (s) => (String(s).toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length > 1 && !STOP.has(w));
const sentences = (s) => String(s).split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);

function summarise(task) {
  const lead = sentences(task.description).slice(0, 2).join(' ');
  const due = task.dueDate ? `due ${new Date(task.dueDate).toISOString().slice(0, 10)}` : 'no due date';
  const count = task.attachments.length;
  return [
    `"${task.title}" is ${STATUS_LABELS[task.status]} with ${task.priority} priority, ${due}.`,
    lead || 'No description has been written yet.',
    `${count} attachment${count === 1 ? '' : 's'}.`,
  ].join('\n');
}

// Keyword search over task text. Image contents are not read, only file names.
function answer(question, tasks) {
  const terms = new Set(words(question));
  const hits = [];
  for (const task of tasks) {
    const passages = [task.title, ...sentences(task.description), ...task.attachments.map((a) => `Attachment: ${a.originalName}`)];
    for (const passage of passages) {
      const score = new Set(words(passage).filter((w) => terms.has(w))).size;
      if (score) hits.push({ score, passage, task });
    }
  }
  hits.sort((a, b) => b.score - a.score);
  const seen = new Set();
  const top = hits.filter((h) => !seen.has(h.passage) && seen.add(h.passage)).slice(0, 3);
  if (!top.length) return { answer: 'I could not find anything about that in the workspace tasks.', sources: [] };
  const sources = new Map(top.map((h) => [String(h.task._id), { taskId: String(h.task._id), title: h.task.title }]));
  return { answer: top.map((h) => h.passage).join('\n'), sources: [...sources.values()] };
}

module.exports = { summarise, answer };
