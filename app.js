
const API_URL = window.ATTENDEASE_API_URL ||
  'https://attendease-q5d5.onrender.com/api/students';

let students = [];
let activeStudentDetailId = null;
let branches = [];
let activeFilter = 'All';
let activeBranch = 'All';

// Escape HTML
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }[character]));
}

// API request
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

// Date helpers
function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function selectedDate() {
  return document.getElementById('attendanceDate')?.value ||
    localDateString();
}

function attendanceForDate(student, date) {
  return (student.attendanceRecords || [])
    .find(record => record.date === date)?.status || '';
}

// Load branches
async function loadBranches() {
  try {
    branches = await apiRequest(`${API_URL}/branches`);

    const options = branches.map(branch =>
      `<option value="${escapeHTML(branch.name)}">${escapeHTML(branch.name)}</option>`
    ).join('');

    const studentSelect = document.getElementById('studentBranch');
    const filterSelect = document.getElementById('branchFilter');

    if (studentSelect) {
      const current = studentSelect.value || 'General';

      studentSelect.innerHTML =
        `<option value="General">General</option>${options}`;

      studentSelect.value = [...studentSelect.options]
        .some(option => option.value === current) ? current : 'General';
    }

    if (filterSelect) {
      const current = filterSelect.value || 'All';

      filterSelect.innerHTML =
        `<option value="All">All branches</option>${options}`;

      filterSelect.value = [...filterSelect.options]
        .some(option => option.value === current) ? current : 'All';

      activeBranch = filterSelect.value;
    }

  } catch (error) {
    console.error('Could not load branches:', error);
  }
}

// Load students
async function loadStudents(showError = true) {
  try {
    students = await apiRequest(API_URL);
    renderTable();

  } catch (error) {
    console.error('Could not load students:', error);

    const table = document.getElementById('studentTable') ||
      document.getElementById('reportTable');

    if (table) {
      table.innerHTML = `
        <tr>
          <td colspan="8">
            Could not connect to backend. Start the backend and refresh this page.
          </td>
        </tr>`;
    }

    if (showError) {
      alert(
        `Backend connection error: ${error.message}\n` +
        'Please check your backend URL and MongoDB connection.'
      );
    }
  }
}

// Add student
async function addStudent() {
  const input = document.getElementById('studentName');
  const branch = document.getElementById('studentBranch')?.value || 'General';

  if (!input || !input.value.trim()) {
    return alert('Please enter a valid student name.');
  }

  try {
    const year = document.getElementById('studentYear')?.value.trim() || '';
    const section = document.getElementById('studentSection')?.value.trim() || '';
    const rollNumber = document.getElementById('studentRollNumber')?.value.trim() || '';

    await apiRequest(`${API_URL}/add`, {
      method: 'POST',
      body: JSON.stringify({
        name: input.value.trim(),
        branch,
        year,
        section,
        rollNumber
      })
    });

    input.value = '';

    ['studentYear', 'studentSection', 'studentRollNumber'].forEach(id => {
      const field = document.getElementById(id);
      if (field) field.value = '';
    });

    await loadStudents();

  } catch (error) {
    alert(error.message);
  }
}

// Create branch
async function createBranch() {
  const input = document.getElementById('newBranchName');

  if (!input?.value.trim()) {
    return alert('Please enter a branch name.');
  }

  try {
    await apiRequest(`${API_URL}/branches`, {
      method: 'POST',
      body: JSON.stringify({
        name: input.value.trim()
      })
    });

    input.value = '';

    await loadBranches();

    alert('Branch saved successfully.');

  } catch (error) {
    alert(error.message);
  }
}

// Mark attendance
async function markAttendance(id, status) {
  try {
    await apiRequest(`${API_URL}/${id}/attendance`, {
      method: 'POST',
      body: JSON.stringify({
        date: selectedDate(),
        status
      })
    });

    await loadStudents(false);

  } catch (error) {
    alert(error.message);
  }
}

// Edit student
async function editStudent(id) {
  const student = students.find(item => item._id === id);

  if (!student) return;

  const newName = prompt('Enter student name', student.name);

  if (newName === null) return;
  if (!newName.trim()) {
    return alert('Student name cannot be empty.');
  }

  const newBranch = prompt(
    'Enter branch name',
    student.branch || 'General'
  );

  if (newBranch === null) return;

  const newYear = prompt('Enter year', student.year || '');
  if (newYear === null) return;

  const newSection = prompt('Enter section', student.section || '');
  if (newSection === null) return;

  const newRollNumber = prompt(
    'Enter roll number',
    student.rollNumber || ''
  );

  if (newRollNumber === null) return;

  try {
    if (
      newBranch.trim() &&
      !branches.some(branch =>
        branch.name.toLowerCase() === newBranch.trim().toLowerCase()
      )
    ) {
      await apiRequest(`${API_URL}/branches`, {
        method: 'POST',
        body: JSON.stringify({
          name: newBranch.trim()
        })
      });

      await loadBranches();
    }

    await apiRequest(`${API_URL}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: newName.trim(),
        branch: newBranch.trim() || 'General',
        year: newYear.trim(),
        section: newSection.trim(),
        rollNumber: newRollNumber.trim()
      })
    });

    await loadStudents(false);

  } catch (error) {
    alert(error.message);
  }
}

// Delete student
async function removeStudent(id) {
  if (!confirm('Are you sure you want to delete this student?')) {
    return;
  }

  try {
    await apiRequest(`${API_URL}/${id}`, {
      method: 'DELETE'
    });

    await loadStudents(false);

    document.getElementById('studentDetail')?.setAttribute('hidden', '');

  } catch (error) {
    alert(error.message);
  }
}

// Visible students
function visibleStudentList() {
  return students.filter(student =>
    (activeFilter === 'All' ||
      attendanceForDate(student, selectedDate()) === activeFilter) &&
    (activeBranch === 'All' ||
      (student.branch || 'General') === activeBranch)
  );
}

// Render table
function renderTable() {
  const visibleStudents = visibleStudentList();
  const tableBody = document.getElementById('studentTable');

  if (tableBody) {
    tableBody.innerHTML = visibleStudents.map((student, index) => {
      const status = attendanceForDate(student, selectedDate());

      return `
        <tr>
          <td>${index + 1}</td>

          <td class="student-name">
            <button class="student-name-button"
              onclick="showStudentDetails('${student._id}')">
              ${escapeHTML(student.name)}
            </button>
          </td>

          <td>${escapeHTML(student.branch || 'General')}</td>
          <td>${escapeHTML(student.year || '—')}</td>
          <td>${escapeHTML(student.section || '—')}</td>
          <td>${escapeHTML(student.rollNumber || '—')}</td>

          <td>
            <span class="status-badge ${status === 'Present' ? 'present' : 'absent'}">
              <i class="fa-solid fa-circle"></i>
              ${status || 'Not marked'}
            </span>

            <div class="attendance-actions">
              <button class="table-action present-action"
                onclick="markAttendance('${student._id}','Present')">
                Present
              </button>

              <button class="table-action absent-action"
                onclick="markAttendance('${student._id}','Absent')">
                Absent
              </button>
            </div>
          </td>

          <td>
            <button class="table-action"
              onclick="editStudent('${student._id}')">
              <i class="fa-solid fa-pen"></i> Edit
            </button>

            <button class="table-action delete-action"
              onclick="removeStudent('${student._id}')">
              <i class="fa-regular fa-trash-can"></i> Delete
            </button>
          </td>
        </tr>`;
    }).join('');

    const empty = document.getElementById('emptyState');

    if (empty) {
      empty.classList.toggle('show', visibleStudents.length === 0);
    }

    const recordCount = document.getElementById('recordCount');

    if (recordCount) {
      recordCount.textContent = visibleStudents.length;
    }
  }

  const reportBody = document.getElementById('reportTable');

  if (reportBody) {
    reportBody.innerHTML = visibleStudents.map((student, index) => {
      const status = attendanceForDate(student, selectedDate()) ||
        student.attendance || 'Absent';

      const total = (student.attendanceRecords || []).length;

      const present = (student.attendanceRecords || [])
        .filter(record => record.status === 'Present').length;

      const percent = total
        ? Math.round(present / total * 100)
        : 0;

      return `
        <tr>
          <td>${index + 1}</td>
          <td class="student-name">${escapeHTML(student.name)}</td>
          <td>${escapeHTML(student.branch || 'General')}</td>
          <td>${escapeHTML(student.year || '—')}</td>
          <td>${escapeHTML(student.section || '—')}</td>
          <td>${escapeHTML(student.rollNumber || '—')}</td>
          <td>
            <span class="status-badge ${status === 'Present' ? 'present' : 'absent'}">
              ${status}
            </span>
          </td>
          <td>${percent}%</td>
        </tr>`;
    }).join('');

    document.getElementById('reportEmptyState')
      ?.classList.toggle('show', visibleStudents.length === 0);
  }

  renderBranchSummary();
  updateSummary();

  if (
    activeStudentDetailId &&
    !document.getElementById('studentDetail')?.hidden
  ) {
    renderStudentDetails();
  }

  document.querySelectorAll('[data-filter]').forEach(button => {
    button.classList.toggle(
      'active',
      button.dataset.filter === activeFilter
    );
  });
}

// Branch summary
function renderBranchSummary() {
  const container = document.getElementById('branchSummary');

  if (!container) return;

  const counts = {};

  students.forEach(student => {
    const branch = student.branch || 'General';
    counts[branch] = (counts[branch] || 0) + 1;
  });

  const names = [
    ...new Set([
      ...branches.map(branch => branch.name),
      ...Object.keys(counts)
    ])
  ].sort();

  container.innerHTML = names.length
    ? names.map(name => `
        <div class="branch-summary-item">
          <strong>${escapeHTML(name)}</strong>
          <span>${counts[name] || 0} student(s)</span>
        </div>
      `).join('')
    : '<p class="panel-description">No branches or students added yet.</p>';
}

// Show student details
function showStudentDetails(id) {
  activeStudentDetailId = id;

  const student = students.find(item => item._id === id);

  if (!student) return;

  const monthInput = document.getElementById('studentMonthFilter');

  if (monthInput && !monthInput.value) {
    monthInput.value = localDateString().slice(0, 7);
  }

  renderStudentDetails();

  const detail = document.getElementById('studentDetail');

  detail.hidden = false;

  detail.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}

// Render student analytics
function renderStudentDetails() {
  const student = students.find(
    item => item._id === activeStudentDetailId
  );

  if (!student) return;

  const records = [...(student.attendanceRecords || [])]
    .sort((a, b) => b.date.localeCompare(a.date));

  const present = records.filter(
    record => record.status === 'Present'
  ).length;

  const absent = records.filter(
    record => record.status === 'Absent'
  ).length;

  const percentage = records.length
    ? Math.round(present / records.length * 100)
    : 0;

  const month = document.getElementById('studentMonthFilter')?.value ||
    localDateString().slice(0, 7);

  const monthRecords = records.filter(
    record => record.date.startsWith(month)
  );

  const monthPresent = monthRecords.filter(
    record => record.status === 'Present'
  ).length;

  const monthPercentage = monthRecords.length
    ? Math.round(monthPresent / monthRecords.length * 100)
    : 0;

  document.getElementById('detailStudentName').textContent =
    student.name;

  document.getElementById('detailStudentBranch').textContent =
    `${student.branch || 'General'} · ${student.year || 'Year not set'} · Section ${student.section || '—'} · Roll ${student.rollNumber || '—'}`;

  document.getElementById('studentPercentage').textContent =
    `${percentage}%`;

  document.getElementById('studentPresentDays').textContent = present;
  document.getElementById('studentAbsentDays').textContent = absent;
  document.getElementById('studentTotalDays').textContent = records.length;

  document.getElementById('studentMonthlyPercentage').textContent =
    `${monthPercentage}%`;

  document.getElementById('studentMonthlyPresentDays').textContent =
    monthPresent;

  document.getElementById('studentMonthlyTotalDays').textContent =
    monthRecords.length;

  document.getElementById('studentHistory').innerHTML = records.length
    ? records.map(record => `
        <tr>
          <td>${escapeHTML(record.date)}</td>
          <td>
            <span class="status-badge ${record.status === 'Present' ? 'present' : 'absent'}">
              ${escapeHTML(record.status)}
            </span>
          </td>
        </tr>
      `).join('')
    : `
        <tr>
          <td colspan="2">
            No dated attendance records yet. Select a date and mark attendance.
          </td>
        </tr>
      `;
}

// Attendance filters
function filterAttendance(status) {
  activeFilter = status;
  renderTable();
}

function resetFilter() {
  activeFilter = 'All';
  renderTable();
}

// Update summary
function updateSummary() {
  const total = students.length;

  const present = students.filter(
    student => attendanceForDate(student, selectedDate()) === 'Present'
  ).length;

  const absent = students.filter(
    student => attendanceForDate(student, selectedDate()) === 'Absent'
  ).length;

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };

  setText('totalStudents', total);
  setText('presentCount', present);
  setText('absentCount', absent);

  const rate = total
    ? Math.round((present / total) * 100)
    : 0;

  setText('attendanceRate', `${rate}%`);

  const progress = document.getElementById('attendanceProgress');

  if (progress) {
    progress.style.width = `${rate}%`;
  }
}

// ======================================
// DOWNLOAD ATTENDANCE AS PDF
// ======================================

function downloadAttendanceCSV() {
  const date = selectedDate();

  const records = students.filter(student =>
    activeBranch === 'All' ||
    (student.branch || 'General') === activeBranch
  );

  if (!records.length) {
    return alert('No students found for the selected branch.');
  }

  if (!window.jspdf || !window.jspdf.jsPDF) {
    return alert('PDF library not loaded. Please refresh the page.');
  }

  const { jsPDF } = window.jspdf;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const present = records.filter(
    student => attendanceForDate(student, date) === 'Present'
  ).length;

  const absent = records.filter(
    student => attendanceForDate(student, date) === 'Absent'
  ).length;

  const notMarked = records.length - present - absent;

  // Report heading
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(42, 45, 85);
  doc.text('AttendEase', 14, 18);

  doc.setFontSize(13);
  doc.setTextColor(80, 80, 95);
  doc.text('Student Attendance Report', 14, 27);

  // Date and branch
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(70, 70, 70);

  doc.text(`Attendance Date: ${date}`, 14, 37);
  doc.text(`Branch: ${activeBranch}`, 14, 44);

  // Attendance summary
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(55, 55, 65);
  doc.text(`Total Students: ${records.length}`, 14, 55);

  doc.setTextColor(30, 140, 80);
  doc.text(`Present: ${present}`, 75, 55);

  doc.setTextColor(210, 65, 65);
  doc.text(`Absent: ${absent}`, 125, 55);

  doc.setTextColor(100, 100, 100);
  doc.text(`Not Marked: ${notMarked}`, 175, 55);

  // Table data
  const tableRows = records.map((student, index) => {
    const status = attendanceForDate(student, date) || 'Not Marked';

    return [
      index + 1,
      student.name || '',
      student.branch || 'General',
      student.year || '-',
      student.section || '-',
      student.rollNumber || '-',
      status
    ];
  });

  // Generate PDF table
  doc.autoTable({
    startY: 63,

    head: [[
      'S.No',
      'Student Name',
      'Branch',
      'Year',
      'Section',
      'Roll Number',
      'Attendance Status'
    ]],

    body: tableRows,

    theme: 'grid',

    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 4,
      textColor: [55, 55, 65],
      lineColor: [220, 222, 230],
      lineWidth: 0.2
    },

    headStyles: {
      fillColor: [91, 92, 226],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center'
    },

    alternateRowStyles: {
      fillColor: [246, 247, 252]
    },

    columnStyles: {
      0: { halign: 'center', cellWidth: 18 },
      1: { cellWidth: 55 },
      2: { cellWidth: 35 },
      3: { halign: 'center', cellWidth: 25 },
      4: { halign: 'center', cellWidth: 25 },
      5: { cellWidth: 45 },
      6: { halign: 'center', cellWidth: 45 }
    },

    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 6) {
        const status = data.cell.raw;

        if (status === 'Present') {
          data.cell.styles.textColor = [30, 140, 80];
          data.cell.styles.fontStyle = 'bold';
        } else if (status === 'Absent') {
          data.cell.styles.textColor = [210, 65, 65];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },

    margin: {
      left: 14,
      right: 14,
      bottom: 18
    }
  });

  // Footer and page numbers
  const pageCount = doc.internal.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    const pageHeight = doc.internal.pageSize.height;
    const pageWidth = doc.internal.pageSize.width;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(130, 130, 140);

    doc.text(
      'AttendEase - Student Attendance Management System',
      14,
      pageHeight - 8
    );

    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  // Download PDF
  doc.save(`AttendEase_Attendance_${date}.pdf`);
}

// Clear all students
async function clearAll() {
  if (!confirm(
    'Are you sure you want to permanently delete all student records from MongoDB?'
  )) {
    return;
  }

  try {
    await apiRequest(`${API_URL}/clear-all`, {
      method: 'DELETE'
    });

    activeFilter = 'All';

    await loadStudents(false);

  } catch (error) {
    alert(error.message);
  }
}

// ======================================
// PAGE INITIALIZATION
// ======================================

document.addEventListener('DOMContentLoaded', async () => {

  const today = document.getElementById('todayLabel');

  if (today) {
    today.textContent = new Date().toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  const dateInput = document.getElementById('attendanceDate');

  if (dateInput) {
    dateInput.value = localDateString();
  }

  document.getElementById('addStudentForm')
    ?.addEventListener('submit', event => {
      event.preventDefault();
      addStudent();
    });

  document.getElementById('addBranchButton')
    ?.addEventListener('click', createBranch);

  document.getElementById('downloadAttendanceButton')
    ?.addEventListener('click', downloadAttendanceCSV);

  dateInput?.addEventListener('change', renderTable);

  document.getElementById('branchFilter')
    ?.addEventListener('change', event => {
      activeBranch = event.target.value;
      renderTable();
    });

  document.getElementById('closeStudentDetail')
    ?.addEventListener('click', () => {
      document.getElementById('studentDetail').hidden = true;
    });

  document.getElementById('studentMonthFilter')
    ?.addEventListener('change', renderStudentDetails);

  await loadBranches();
  await loadStudents();

  // Refresh students every 10 seconds
  setInterval(() => {
    if (!document.hidden) {
      loadStudents(false);
    }
  }, 10000);

});
