const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema({
    date: { type: String, required: true },
    status: { type: String, enum: ['Present', 'Absent'], required: true }
}, { _id: false });

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Student name is required'],
        trim: true
    },
    branch: {
        type: String,
        required: true,
        trim: true,
        default: 'General'
    },
    year: { type: String, trim: true, default: '' },
    section: { type: String, trim: true, default: '' },
    rollNumber: { type: String, trim: true, default: '' },
    attendance: {
        type: String,
        enum: ['Present', 'Absent'],
        default: 'Absent'
    },
    attendanceRecords: { type: [attendanceRecordSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
