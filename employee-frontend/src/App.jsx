import React, { useEffect, useState } from 'react';
import { getEmployees, addEmployee, updateEmployee, deleteEmployee } from './api';
import './App.css';

function App() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', designation: '', salary: '' });
  const [editId, setEditId] = useState(null); // track which employee is being edited

  // Load employees when page loads
  useEffect(() => {
    loadEmployees();
  }, []);

  async function loadEmployees() {
    const data = await getEmployees();
    setEmployees(data);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (editId) {
      // If editId is set → update employee
      await updateEmployee(editId, form);
      setEditId(null);
    } else {
      // Otherwise → add new employee
      await addEmployee(form);
    }

    // Reset form and reload employees
    setForm({ name: '', email: '', designation: '', salary: '' });
    loadEmployees();
  }

  async function handleDelete(id) {
    await deleteEmployee(id);
    loadEmployees();
  }

  function handleEdit(emp) {
    setEditId(emp.id)
    setForm({
      name: emp.name,
      email: emp.email,
      designation: emp.designation,
      salary: emp.salary
    });
    setEditId(emp.id);
  }

  return (
    <div className="container">
      <h1>Employee Management</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: '20px' }}>
        <input
          placeholder="Name"
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
        />
        <input
          placeholder="Email"
          value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })}
        />
        <input
          placeholder="Designation"
          value={form.designation}
          onChange={e => setForm({ ...form, designation: e.target.value })}
        />
        <input
          placeholder="Salary"
          value={form.salary}
          onChange={e => setForm({ ...form, salary: e.target.value })}
        />

        <button type="submit">
          {editId ? 'Update Employee' : 'Add Employee'}
        </button>
      </form>

      <table border="1" cellPadding="10">
        <thead>
          <tr>
            <th>Sq No</th><th>ID</th><th>Name</th><th>Email</th><th>Designation</th><th>Salary</th><th>Action</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((emp, index) => (
            <tr key={emp.id}>
              <td>{index +1}</td>
              <td>{emp.id}</td>
              <td>{emp.name}</td>
              <td>{emp.email}</td>
              <td>{emp.designation}</td>
              <td>{emp.salary}</td>
              <td>
                <select
                  onChange={(e) => {
                    const action = e.target.value;
                    if (action === 'edit') {
                      handleEdit(emp);
                    } else if (action === 'delete') {
                      handleDelete(emp.id);
                    }
                    e.target.value = ''; // reset dropdown
                  }}
                >
                  <option value="">Choose Action</option>
                  <option value="edit">Edit</option>
                  <option value="delete">Delete</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
