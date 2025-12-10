const Operator = require('../models/Operator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';

exports.register = async (req, res) => {
  const { name, username, password } = req.body;
  try {
    let op = await Operator.findOne({ username });
    if (op) return res.status(400).json({ msg: 'Operator already exists' });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    op = new Operator({ name, username, password: hashed });
    await op.save();

    const payload = { operator: { id: op.id, name: op.name } };
    const token = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn });

    res.json({ token, operator: { id: op.id, name: op.name, username: op.username } });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.login = async (req, res) => {
  const { username, password } = req.body;
  try {
    const op = await Operator.findOne({ username });
    if (!op) return res.status(400).json({ msg: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, op.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

    const payload = { operator: { id: op.id, name: op.name } };
    const token = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn });

    res.json({ token, operator: { id: op.id, name: op.name, username: op.username } });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};
