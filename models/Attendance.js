const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  faculty: { 
    type: mongoose.Schema.Types.ObjectId,
     ref: 'Faculty',
      required: true 
    },
  date: { 
    type: String,
     required: true
     },          
  status: { 
    type: String, 
    enum: ['Present', 'Absent', 'Leave'],
     default: 'Present' },
  time: { type: String }
});

attendanceSchema.index({ faculty: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);