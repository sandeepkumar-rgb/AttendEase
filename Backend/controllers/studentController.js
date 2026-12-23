const mongoose = require('mongoose');
const Student = require('../models/Student');
const Branch = require('../models/Branch');

// GET /api/students
const getStudents = async (req, res) => {
    try {
        const students = await Student.find().sort({ createdAt: 1 });
        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// POST /api/students/add
const addStudent = async (req, res) => {
    try {
        const name = req.body.name?.trim();
        const branch = req.body.branch?.trim() || 'General';
        const year = req.body.year?.trim() || '';
        const section = req.body.section?.trim() || '';
        const rollNumber = req.body.rollNumber?.trim() || '';
        if (!name) return res.status(400).json({ message: 'Please enter a student name.' });
        const student = await Student.create({ name, branch, year, section, rollNumber, attendance: 'Absent' });
        res.status(201).json({ message: 'Student added successfully.', student });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// PATCH /api/students/:id
const updateStudent = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid student ID.' });
        const updates = {};
        if (typeof req.body.name === 'string') {
            const name = req.body.name.trim();
            if (!name) return res.status(400).json({ message: 'Student name cannot be empty.' });
            updates.name = name;
        }
        if (typeof req.body.branch === 'string' && req.body.branch.trim()) updates.branch = req.body.branch.trim();
        if (typeof req.body.year === 'string') updates.year = req.body.year.trim();
        if (typeof req.body.section === 'string') updates.section = req.body.section.trim();
        if (typeof req.body.rollNumber === 'string') updates.rollNumber = req.body.rollNumber.trim();
        if (['Present', 'Absent'].includes(req.body.attendance)) updates.attendance = req.body.attendance;
        if (!Object.keys(updates).length) return res.status(400).json({ message: 'No valid changes were provided.' });
        const student = await Student.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
        if (!student) return res.status(404).json({ message: 'Student not found.' });
        res.status(200).json({ message: 'Student updated successfully.', student });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// POST /api/students/:id/attendance - save or update attendance for a date
const saveAttendance = async (req, res) => {
    try {
        const { date, status } = req.body;
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid student ID.' });
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !['Present', 'Absent'].includes(status)) {
            return res.status(400).json({ message: 'Select a valid date and attendance status.' });
        }
        const student = await Student.findById(req.params.id);
        if (!student) return res.status(404).json({ message: 'Student not found.' });
        const existing = student.attendanceRecords.find(record => record.date === date);
        if (existing) existing.status = status;
        else student.attendanceRecords.push({ date, status });
        student.attendance = status;
        await student.save();
        res.status(200).json({ message: 'Attendance saved successfully.', student });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// GET /api/students/branches
const getBranches = async (req, res) => {
    try {
        const branches = await Branch.find().sort({ name: 1 });
        res.status(200).json(branches);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// POST /api/students/branches
const addBranch = async (req, res) => {
    try {
        const name = req.body.name?.trim();
        if (!name) return res.status(400).json({ message: 'Enter a branch name.' });
        const branch = await Branch.findOneAndUpdate(
            { name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
            { $setOnInsert: { name } },
            { new: true, upsert: true, runValidators: true }
        );
        res.status(201).json({ message: 'Branch saved successfully.', branch });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// DELETE /api/students/:id
const deleteStudent = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid student ID.' });
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) return res.status(404).json({ message: 'Student not found.' });
        res.status(200).json({ message: 'Student deleted successfully.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// DELETE /api/students
const clearStudents = async (req, res) => {
    try {
        await Student.deleteMany({});
        res.status(200).json({ message: 'All student records deleted.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getStudents, addStudent, updateStudent, deleteStudent, clearStudents, saveAttendance, getBranches, addBranch };
