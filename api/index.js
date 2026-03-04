const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const app = express();
const port = 9999;

// Cho phép gọi API từ frontend
app.use(cors());

// Cho phép truy cập ảnh đã upload
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Cấu hình lưu file với multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // lưu trong thư mục uploads
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});
const upload = multer({ storage });

// Tạo kết nối MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'mysql',
  database: 'users'
});

// Kết nối MySQL
db.connect(err => {
  if (err) throw err;
  console.log('✅ Đã kết nối MySQL');
});

// CREATE (nhận form-data có ảnh)
app.post('/users', upload.single('image'), (req, res) => {
  const { name, email, password } = req.body;
  const image = req.file ? req.file.filename : null;
    console.log('BODY:', req.body);
  console.log('FILE:', req.file); // <- nếu null, frontend đang sai field name

  const sql = 'INSERT INTO users (username, email, password, images) VALUES (?, ?, ?, ?)';
  db.query(sql, [name, email, password, image], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: result.insertId, name, email, image });
  });
});

// READ ALL
app.get('/users', (req, res) => {
  db.query('SELECT * FROM users', (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    // Trả link ảnh đầy đủ nếu có
    const mapped = results.map(user => ({
      ...user,
      imageUrl: user.image ? `http://localhost:${port}/uploads/${user.image}` : null
    }));
    res.json(mapped);
  });
});

// READ ONE
app.get('/users/:id', (req, res) => {
  db.query('SELECT * FROM users WHERE id = ?', [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: 'User not found' });

    const user = results[0];
    user.imageUrl = user.image ? `http://localhost:${port}/uploads/${user.image}` : null;
    res.json(user);
  });
});

// UPDATE (không cập nhật ảnh)
app.put('/users/:id', (req, res) => {
  const { name, email } = req.body;
  const sql = 'UPDATE users SET username = ?, email = ? WHERE id = ?';
  db.query(sql, [name, email, req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'User updated' });
  });
});

// DELETE
app.delete('/users/:id', (req, res) => {
  db.query('DELETE FROM users WHERE id = ?', [req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'User deleted' });
  });
});

app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});
