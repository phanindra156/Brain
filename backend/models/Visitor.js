const mongoose = require('mongoose');

const VisitorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  mobile: { type: String, required: true },
  purpose: { type: String, required: true },
  entryTime: { type: Date, required: true, default: Date.now },
  exitTime: { type: Date, default: null },
  date: { type: String, required: true }, // YYYY-MM-DD for quick search
  operator: {
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'Operator' },
    name: { type: String }
  }
}, { timestamps: true });

module.exports = mongoose.model('Visitor', VisitorSchema);
