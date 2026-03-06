const employees = ["Prathmesh", "Supriya", "Shardul", "Om", "Aradhya", "Harsh", "Arnav", "Pankaj", "Chiru"];
const attendanceBody = document.getElementById('attendanceBody');
const addRowBtn = document.getElementById('addRowBtn');
const clearDataBtn = document.getElementById('clearDataBtn');
const emptyState = document.getElementById('emptyState');
const tableResponsive = document.querySelector('.table-responsive');
const toast = document.getElementById('toast');

const LOCAL_STORAGE_KEY = 'employeeAttendanceData';
let saveTimeout;

// Generate unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// Show auto-save toast
function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    // small delay to allow display:block to apply before animating
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 300); // match css transition duration
    }, 2000);
}

// Load data
function loadData() {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// Save data
function saveData(data, showNotification = true) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));

    if (showNotification) {
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(() => {
            showToast('Changes saved!');
        }, 500);
    }
}

// Render the entire table
function renderTable() {
    attendanceBody.innerHTML = '';
    const data = loadData();

    if (data.length === 0) {
        tableResponsive.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    } else {
        tableResponsive.classList.remove('hidden');
        emptyState.classList.add('hidden');
    }

    // Sort chronologically (newest first)
    data.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    data.forEach((row) => {
        const tr = document.createElement('tr');
        tr.dataset.id = row.id;

        // Date Column
        const dateTd = document.createElement('td');
        const dateInput = document.createElement('input');
        dateInput.type = 'date';
        dateInput.value = row.date;
        dateInput.addEventListener('change', (e) => updateDate(row.id, e.target.value));
        dateTd.appendChild(dateInput);
        tr.appendChild(dateTd);

        // Employee Columns
        employees.forEach(emp => {
            const td = document.createElement('td');
            const select = document.createElement('select');

            const options = [
                { value: '', text: 'Select...' },
                { value: 'Present', text: 'Present' },
                { value: 'Absent', text: 'Absent' },
                { value: 'Half-Day', text: 'Half-Day' }
            ];

            options.forEach(opt => {
                const optionEl = document.createElement('option');
                optionEl.value = opt.value;
                optionEl.textContent = opt.text;
                if (row.attendance[emp] === opt.value) {
                    optionEl.selected = true;
                }
                select.appendChild(optionEl);
            });

            // Initial style
            updateSelectStyle(select);

            // Change listener
            select.addEventListener('change', (e) => {
                const status = e.target.value;
                updateSelectStyle(select);
                updateAttendance(row.id, emp, status);
            });

            td.appendChild(select);
            tr.appendChild(td);
        });

        // Action Column (Delete)
        const actionTd = document.createElement('td');
        actionTd.className = 'actions-col';
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'icon-btn';
        deleteBtn.title = 'Delete Row';
        deleteBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>';
        deleteBtn.addEventListener('click', () => deleteRow(row.id));
        actionTd.appendChild(deleteBtn);
        tr.appendChild(actionTd);

        attendanceBody.appendChild(tr);
    });
}

function updateSelectStyle(select) {
    select.classList.remove('present', 'absent', 'leave', 'empty');
    if (select.value === 'Present') select.classList.add('present');
    else if (select.value === 'Absent') select.classList.add('absent');
    else if (select.value === 'Leave') select.classList.add('leave');
    else select.classList.add('empty');
}

function updateDate(id, newDate) {
    const data = loadData();
    const row = data.find(r => r.id === id);
    if (row) {
        row.date = newDate;
        saveData(data);
    }
}

function updateAttendance(id, employee, status) {
    const data = loadData();
    const row = data.find(r => r.id === id);
    if (row) {
        row.attendance[employee] = status;
        saveData(data);
    }
}

function addRow() {
    const data = loadData();

    // Default to today or the day after the latest date
    let newDateStr = new Date().toISOString().split('T')[0];

    if (data.length > 0) {
        // Sort to find latest
        const sortedData = [...data].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
        const latestDate = new Date(sortedData[0].date);

        if (!isNaN(latestDate.getTime())) {
            // Add 1 day
            latestDate.setDate(latestDate.getDate() + 1);
            newDateStr = latestDate.toISOString().split('T')[0];
        }
    }

    const newRow = {
        id: generateId(),
        date: newDateStr,
        attendance: {}
    };

    employees.forEach(emp => {
        newRow.attendance[emp] = ''; // Default empty
    });

    data.push(newRow);
    saveData(data, false); // Don't show toast for adding row

    renderTable();
}

function deleteRow(id) {
    if (confirm('Delete this attendance record?')) {
        let data = loadData();
        data = data.filter(r => r.id !== id);
        saveData(data, false);
        renderTable();
        showToast('Record deleted');
    }
}

function clearData() {
    const data = loadData();
    if (data.length === 0) return;

    if (confirm('Are you sure you want to completely clear all attendance data? This cannot be undone.')) {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        renderTable();
        showToast('All data cleared');
    }
}

// Event Listeners
addRowBtn.addEventListener('click', addRow);
clearDataBtn.addEventListener('click', clearData);

// Startup
document.addEventListener('DOMContentLoaded', () => {
    const data = loadData();
    if (data.length === 0) {
        addRow(); // Auto-add one row if completely empty
    } else {
        renderTable();
    }
});
