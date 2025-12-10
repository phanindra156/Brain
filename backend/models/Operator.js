const mongoose = require('mongoose');

const OperatorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true }, // unique operator credential
  password: { type: String, required: true }, // hashed
  role: { type: String, default: 'operator' }
}, { timestamps: true });

module.exports = mongoose.model('Operator', OperatorSchema);
