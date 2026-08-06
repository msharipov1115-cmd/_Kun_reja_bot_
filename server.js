require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const TelegramBot = require('node-telegram-bot-api');

const BOT_TOKEN = process.env.BOT_TOKEN || '';
const PUBLIC_URL = process.env.PUBLIC_URL || '';
const PORT = process.env.PORT || 3000;

const TASKS_FILE = path.join(__dirname, 'data', 'tasks.json');
if (!fs.existsSync(path.join(__dirname, 'data'))) fs.mkdirSync(path.join(__dirname, 'data'));
if (!fs.existsSync(TASKS_FILE)) fs.writeFileSync(TASKS_FILE, '[]');

function readTasks() { return JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8')); }
function writeTasks(data) { fs.writeFileSync(TASKS_FILE, JSON.stringify(data, null, 2)); }

let bot = null;
if (BOT_TOKEN) {
  bot = new TelegramBot(BOT_TOKEN, { polling: true });

  bot.onText(/\/start/, (msg) => {
    const opts = PUBLIC_URL
      ? { reply_markup: { inline_keyboard: [[{ text: 'Kun rejani ochish', web_app: { url: PUBLIC_URL } }]] } }
      : {};
    bot.sendMessage(msg.chat.id, 'Xush kelibsiz! Kunlik vazifa taxtasini ochish uchun tugmani bosing.', opts);
  });
} else {
  console.warn('BOT_TOKEN topilmadi — .env faylini tekshiring. Bot ishga tushmadi, faqat server ishlaydi.');
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/tasks', (req, res) => {
  res.json(readTasks());
});

app.post('/api/tasks', (req, res) => {
  const { id, person, title, date, time, note, done, chatId } = req.body;
  if (!title || !person) return res.status(400).json({ error: 'person va title majburiy' });

  const tasks = readTasks();
  const existingIdx = id ? tasks.findIndex(t => t.id === id) : -1;

  const task = {
    id: id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)),
    person, title, date: date || '', time: time || '', note: note || '',
    done: !!done,
    chatId: chatId || (existingIdx >= 0 ? tasks[existingIdx].chatId : null),
    reminded12h: existingIdx >= 0 ? tasks[existingIdx].reminded12h : false
  };

  if (existingIdx >= 0) tasks[existingIdx] = task; else tasks.push(task);
  writeTasks(tasks);
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const tasks = readTasks().filter(t => t.id !== req.params.id);
  writeTasks(tasks);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Server ${PORT}-portda ishga tushdi`));

cron.schedule('*/15 * * * *', () => {
  if (!bot) return;
  const tasks = readTasks();
  const now = new Date();
  let changed = false;

  tasks.forEach(task => {
    if (task.done || task.reminded12h || !task.date || !task.time || !task.chatId) return;
    const target = new Date(`${task.date}T${task.time}`);
    const diffHours = (target - now) / 36e5;

    if (diffHours <= 12 && diffHours > 0) {
      bot.sendMessage(
        task.chatId,
        `Eslatma: "${task.title}" vazifasi ${task.date} kuni soat ${task.time} da rejalashtirilgan (12 soatdan kam qoldi).`
      ).catch(() => {});
      task.reminded12h = true;
      changed = true;
    }
  });

  if (changed) writeTasks(tasks);
});
