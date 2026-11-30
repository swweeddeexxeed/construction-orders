const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(cors());

const SECRET_KEY = "super_secret_key_for_coursework";

// Инициализация БД (SQLite создаст файл database.db автоматически)
const db = new sqlite3.Database('./database.db');
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        password TEXT,
        role TEXT DEFAULT 'client'
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        description TEXT,
        status TEXT DEFAULT 'new',
        client_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    // Создаем админа по умолчанию: логин admin@mail.ru, пароль 123456
    const hash = bcrypt.hashSync("123456", 10);
    db.run(`INSERT OR IGNORE INTO users (id, email, password, role) VALUES (1, 'admin@mail.ru', '${hash}', 'admin')`);
});

// Проверка токена авторизации
const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.sendStatus(401);
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// Регистрация
app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    db.run(`INSERT INTO users (email, password) VALUES (?, ?)`, [email, hash], function(err) {
        if (err) return res.status(400).json({ error: "Пользователь существует" });
        res.json({ id: this.lastID, email, role: 'client' });
    });
});

// Авторизация
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ error: "Неверный логин или пароль" });
        }
        const token = jwt.sign({ id: user.id, role: user.role }, SECRET_KEY);
        res.json({ token, role: user.role, email: user.email });
    });
});

// Получить заказы (Админ видит все, Клиент только свои)
app.get('/api/orders', authenticateToken, (req, res) => {
    let query = req.user.role === 'admin' ? `SELECT * FROM orders` : `SELECT * FROM orders WHERE client_id = ?`;
    let params = req.user.role === 'admin' ? [] : [req.user.id];
    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Создать заказ
app.post('/api/orders', authenticateToken, (req, res) => {
    const { title, description } = req.body;
    db.run(`INSERT INTO orders (title, description, client_id) VALUES (?, ?, ?)`, 
        [title, description, req.user.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, title, description, status: 'new' });
    });
});

// Обновить статус (только админ)
app.put('/api/orders/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: "Нет прав" });
    const { status } = req.body;
    db.run(`UPDATE orders SET status = ? WHERE id = ?`, [status, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Удалить заказ (только админ)
app.delete('/api/orders/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: "Нет прав" });
    db.run(`DELETE FROM orders WHERE id = ?`, [req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

app.listen(5000, () => console.log('Сервер запущен на порту 5000'));
