require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Faculty = require('./models/Faculty');
const Attendance = require('./models/Attendance');
const auth = require('./middleware/auth');

const app = express();
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

const todayStr = () => new Date().toLocaleDateString('en-CA');

app.post('/api/faculty/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await Faculty.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Faculty already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const faculty = await Faculty.create({ name, email, password: hashed });
    res.status(201).json({ message: 'Faculty registered', id: faculty._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/faculty/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const faculty = await Faculty.findOne({ email });
    if (!faculty) return res.status(400).json({ message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, faculty.password);
    if (!match) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: faculty._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ message: 'Login successful', token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/attendance', auth, async (req, res) => {
  try {
    const date = todayStr();
    const already = await Attendance.findOne({ faculty: req.user.id, date });
    if (already) return res.status(400).json({ message: 'Attendance already marked today' });

    const record = await Attendance.create({
      faculty: req.user.id,
      date,
      status: req.body.status || 'Present',
      time: new Date().toLocaleTimeString()
    });
    res.status(201).json({ message: 'Attendance marked', record });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/attendance/today', auth, async (req, res) => {
  try {
    const records = await Attendance.find({ date: todayStr() }).populate('faculty', 'name email');
    res.json({ date: todayStr(), count: records.length, records });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/attendance', auth, async (req, res) => {
  try {
    const { date } = req.query;
    const filter = date ? { date } : {};
    const records = await Attendance.find(filter).populate('faculty', 'name email');
    res.json({ count: records.length, records });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.listen(process.env.PORT || 5000, () => console.log('Server running'));