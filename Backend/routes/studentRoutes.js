const express = require('express');
const router = express.Router();
const {
    getStudents, addStudent, updateStudent, deleteStudent, clearStudents,
    saveAttendance, getBranches, addBranch
} = require('../controllers/studentController');

router.get('/branches', getBranches);
router.post('/branches', addBranch);
router.get('/', getStudents);
router.post('/add', addStudent);
router.delete('/clear-all', clearStudents);
router.post('/:id/attendance', saveAttendance);
router.patch('/:id', updateStudent);
router.delete('/:id', deleteStudent);

module.exports = router;
