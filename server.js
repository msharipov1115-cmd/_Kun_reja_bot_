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
  console.log('Bot ishga tushdi, token mavjud.');

  bot.onText(/\/start/, (msg) => {
    const opts = PUBLIC_URL
      ? { reply_markup: { inline_keyboard: [[{ text: 'Kun rejani ochish', web_app: { url: PUBLIC_URL } }]] } }
      : {};
    bot.sendMessage(msg.chat.id, 'Xush kelibsiz! Kunlik vazifa taxtasini ochish uchun tugmani bosing.', opts);
  });

  bot.on('polling_error', (err) => {
    console.error('Polling xatosi:', err.message);
  });
} else {
  console.warn('BOT_TOKEN topilmadi.');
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
  console.log('Vazifa saqlandi:', task.title, '| chatId:', task.chatId);
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const tasks = readTasks().filter(t => t.id !== req.params.id);
  writeTasks(tasks);
  res.json({ ok: true });
});

app.post('/api/test-send', async (req, res) => {
  const { chatId } = req.body;
  if (!bot) return res.status(500).json({ ok: false, error: 'Bot ishga tushmagan (BOT_TOKEN yo\'q)' });
  if (!chatId) return res.status(400).json({ ok: false, error: 'chatId topilmadi' });

  try {
    await bot.sendMessage(chatId, 'Bu sinov xabari. Agar shuni ko\'ryapsiz, eslatma tizimi ishlaydi.');
    console.log('Sinov xabari muvaffaqiyatli yuborildi:', chatId);
    res.json({ ok: true });
  } catch (err) {
    console.error('Sinov xabari xatosi:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => console.log(`Server ${PORT}-portda ishga tushdi`));

cron.schedule('*/15 * * * *', () => {
  if (!bot) return;
  const tasks = readTasks();
  const now = new Date();
  let changed = false;
  console.log('Cron ishga tushdi, vazifalar soni:', tasks.length);

  tasks.forEach(task => {
    if (task.done || task.reminded12h || !task.date || !task.time || !task.chatId) return;
    const target = new Date(`${task.date}T${task.time}`);
    const diffHours = (target - now) / 36e5;

    if (diffHours <= 3 && diffHours > 0) {
      bot.sendMessage(
        task.chatId,
        `Eslatma: "${task.title}" vazifasi ${task.date} kuni soat ${task.time} da rejalashtirilgan (3 soatdan kam qoldi).`
      ).then(() => {
        console.log('Eslatma yuborildi:', task.title);
      }).catch((err) => {
        console.error('Eslatma yuborishda xato:', task.title, '-', err.message);
      });
      task.reminded12h = true;
      changed = true;
    }
  });

  if (changed) writeTasks(tasks);
});
