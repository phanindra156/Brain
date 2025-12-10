const Visitor = require('../models/Visitor');
const { default: mongoose } = require('mongoose');

exports.createVisitor = async (req, res) => {
  const { name, mobile, purpose } = req.body;

  try {
    const dateKey = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const visitor = new Visitor({
      name,
      mobile,
      purpose,
      entryTime: new Date(),
      date: dateKey,
      operator: { id: req.operator.id, name: req.operator.name }
    });
    await visitor.save();
    res.status(201).json(visitor);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.updateExit = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ msg: 'Invalid visitor ID' });

  try {
    const visitor = await Visitor.findById(id);
    if (!visitor) return res.status(404).json({ msg: 'Visitor not found' });

    visitor.exitTime = new Date();
    await visitor.save();
    res.json(visitor);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.getVisitors = async (req, res) => {
  // Accepts query param: date=YYYY-MM-DD OR optional operator filter
  const { date } = req.query;
  try {
    let query = {};
    if (date) query.date = date;
    // default: return last 100 for safety
    const visitors = await Visitor.find(query).sort({ entryTime: -1 }).limit(100);
    res.json(visitors);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

exports.getTodayVisitors = async (req, res) => {
  const dateKey = new Date().toISOString().slice(0, 10);
  try {
    const visitors = await Visitor.find({ date: dateKey }).sort({ entryTime: -1 });
    res.json(visitors);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};
