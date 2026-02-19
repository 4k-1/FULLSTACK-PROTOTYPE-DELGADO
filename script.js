// ============================================
// GLOBAL STATE & CONFIGURATION
// ============================================

let currentUser = null;
const STORAGE_KEY = 'ipt_demo_v1';

// Database object that will be persisted
window.db = {
  accounts: [],
  departments: [],
  employees: [],
  requests: []
};

// ============================================
// STORAGE PERSISTENCE
// ============================================

function loadFromStorage() {
  const stored = localStorage.getItem(STORAGE_KEY);
  
  if (stored) {
    try {
      window.db = JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse storage:', e);
      seedDatabase();
    }
  } else {
    seedDatabase();
  }
}

function seedDatabase() {
  window.db = {
    accounts: [
      {
        id: 'admin-001',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        password: 'Password123!',
        role: 'admin',
        verified: true,
        createdAt: new Date().toISOString()
      }
    ],
    departments: [
      {
        id: 'dept-001',
        name: 'Engineering',
        description: 'Software and hardware engineering team'
      },
      {
        id: 'dept-002',
        name: 'HR',
        description: 'Human Resources department'
      }
    ],
    employees: [
      {
        id: 'emp-001',
        employeeId: 'EMP-00001',
        userEmail: 'admin@example.com',
        position: 'Senior Software Engineer',
        departmentId: 'dept-001',
        hireDate: '2023-01-15'
      },
      {
        id: 'emp-002',
        employeeId: 'EMP-00002',
        userEmail: 'sarah@example.com',
        position: 'Product Manager',
        departmentId: 'dept-001',
        hireDate: '2023-03-22'
      },
      {
        id: 'emp-003',
        employeeId: 'EMP-00003',
        userEmail: 'john@example.com',
        position: 'HR Specialist',
        departmentId: 'dept-002',
        hireDate: '2023-02-10'
      }
    ],
    requests: []
  };
  saveToStorage();
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================

function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000);
}

// ============================================
// AUTH STATE MANAGEMENT
// ============================================

function setAuthState(isAuth, user = null) {
  currentUser = user;
  const body = document.body;

  if (isAuth) {
    body.classList.remove('not-authenticated');
    body.classList.add('authenticated');
    
    if (user && user.role === 'admin') {
      body.classList.add('is-admin');
    } else {
      body.classList.remove('is-admin');
    }

    // Update user dropdown
    const userDropdown = document.getElementById('userDropdown');
    if (userDropdown && user) {
      userDropdown.textContent = user.firstName + ' ' + user.lastName;
    }
  } else {
    body.classList.add('not-authenticated');
    body.classList.remove('authenticated', 'is-admin');
    currentUser = null;
  }
}

function restoreAuthState() {
  const authToken = localStorage.getItem('auth_token');
  if (authToken) {
    const account = window.db.accounts.find(acc => acc.email === authToken);
    if (account) {
      setAuthState(true, account);
      return true;
    } else {
      localStorage.removeItem('auth_token');
      return false;
    }
  }
  return false;
}

// ============================================
// ROUTING
// ============================================

function navigateTo(hash) {
  window.location.hash = hash;
}

function handleRouting() {
  const hash = window.location.hash.slice(1) || '/';
  const [route, ...params] = hash.split('/').filter(Boolean);
  const pageName = route ? `${route}-page` : 'home-page';

  console.log('handleRouting:', { hash, route, pageName, currentUser: currentUser?.email });

  // Hide all pages
  const pages = document.querySelectorAll('.page');
  pages.forEach(page => page.classList.remove('active'));

  // Protected routes
  const protectedRoutes = ['profile', 'requests', 'accounts', 'employees', 'departments'];
  const adminRoutes = ['accounts', 'employees', 'departments'];

  if (protectedRoutes.includes(route) && !currentUser) {
    navigateTo('#/login');
    showToast('Please log in first', 'info');
    return;
  }

  if (adminRoutes.includes(route) && (!currentUser || currentUser.role !== 'admin')) {
    navigateTo('#/');
    showToast('Admin access required', 'error');
    return;
  }

  // Show requested page
  const page = document.getElementById(pageName);
  console.log('Page element:', pageName, page);
  
  if (page) {
    page.classList.add('active');

    // Call render functions based on route
    if (route === 'profile') {
      console.log('Calling renderProfile');
      renderProfile();
    } else if (route === 'accounts') {
      console.log('Calling renderAccountsList');
      renderAccountsList();
    } else if (route === 'employees') {
      console.log('Calling renderEmployeesTable');
      renderEmployeesTable();
    } else if (route === 'departments') {
      console.log('Calling renderDepartmentsList');
      renderDepartmentsList();
    } else if (route === 'requests') {
      console.log('Calling renderRequestsList');
      renderRequestsList();
    }
  } else if (route !== '') {
    // Unknown route, go home
    navigateTo('#/');
  }
}

window.addEventListener('hashchange', handleRouting);

// ============================================
// REGISTRATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');
  const logoutBtn = document.getElementById('logoutBtn');
  const verifyBtn = document.getElementById('verifyBtn');
  const newRequestBtn = document.getElementById('newRequestBtn');
  const addItemBtn = document.getElementById('addItemBtn');

  // Load data and auth state
  loadFromStorage();
  restoreAuthState();

  // Handle page load - go to home if no hash
  if (!window.location.hash) {
    window.location.hash = '#/';
  } else {
    handleRouting();
  }

  // ========== REGISTRATION ==========
  if (registerForm) {
    registerForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const firstName = document.getElementById('regFirst').value.trim();
      const lastName = document.getElementById('regLast').value.trim();
      const email = document.getElementById('regEmail').value.trim().toLowerCase();
      const password = document.getElementById('regPassword').value;

      // Validation
      if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
      }

      // Check if email exists
      if (window.db.accounts.some(acc => acc.email === email)) {
        showToast('This email is already registered', 'error');
        return;
      }

      // Create new account
      const newAccount = {
        id: 'user-' + Date.now(),
        firstName,
        lastName,
        email,
        password, // In real app, this would be hashed
        role: 'user',
        verified: false,
        createdAt: new Date().toISOString()
      };

      window.db.accounts.push(newAccount);
      saveToStorage();

      // Store email for verification
      localStorage.setItem('unverified_email', email);

      showToast('Registration successful! Please verify your email.', 'success');
      navigateTo('#/verify-email');
      registerForm.reset();
    });
  }

  // ========== EMAIL VERIFICATION ==========
  if (verifyBtn) {
    verifyBtn.addEventListener('click', function() {
      const unverifiedEmail = localStorage.getItem('unverified_email');

      if (!unverifiedEmail) {
        showToast('No pending verification', 'error');
        return;
      }

      const account = window.db.accounts.find(acc => acc.email === unverifiedEmail);
      if (account) {
        account.verified = true;
        saveToStorage();
        localStorage.removeItem('unverified_email');

        showToast('Email verified! You can now log in.', 'success');
        navigateTo('#/login');
      }
    });

    // Update verify message on page enter
    const unverifiedEmail = localStorage.getItem('unverified_email');
    const verifyMessage = document.getElementById('verifyMessage');
    if (verifyMessage && unverifiedEmail) {
      verifyMessage.textContent = `A verification email has been sent to: ${unverifiedEmail}`;
    }
  }

  // ========== LOGIN ==========
  if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      const password = document.getElementById('loginPassword').value;
      const loginError = document.getElementById('loginError');

      // Find account
      const account = window.db.accounts.find(acc => 
        acc.email === email && 
        acc.password === password && 
        acc.verified === true
      );

      if (account) {
        localStorage.setItem('auth_token', email);
        setAuthState(true, account);
        showToast(`Welcome back, ${account.firstName}!`, 'success');
        navigateTo('#/profile');
        loginForm.reset();
        if (loginError) loginError.textContent = '';
      } else {
        if (loginError) {
          loginError.textContent = 'Invalid email, password, or account not verified.';
        }
        showToast('Login failed', 'error');
      }
    });
  }

  // ========== LOGOUT ==========
  if (logoutBtn) {
    logoutBtn.addEventListener('click', function(e) {
      e.preventDefault();
      localStorage.removeItem('auth_token');
      setAuthState(false);
      showToast('You have been logged out', 'info');
      navigateTo('#/');
    });
  }

  // ========== REQUESTS FEATURE ==========
  if (newRequestBtn) {
    newRequestBtn.addEventListener('click', function() {
      const requestModal = new bootstrap.Modal(document.getElementById('requestModal'));
      requestModal.show();
    });
  }

  if (addItemBtn) {
    addItemBtn.addEventListener('click', function() {
      const itemsList = document.getElementById('itemsList');
      const newRow = document.createElement('div');
      newRow.className = 'input-group mb-2 item-row';
      newRow.innerHTML = `
        <input type="text" class="form-control" placeholder="Item Name" required>
        <input type="number" class="form-control" placeholder="Qty" min="1" value="1" required>
        <button type="button" class="btn btn-danger remove-item">×</button>
      `;

      const removeBtn = newRow.querySelector('.remove-item');
      removeBtn.addEventListener('click', function() {
        newRow.remove();
      });

      itemsList.appendChild(newRow);

      // Update remove button visibility
      updateItemRemoveButtons();
    });
  }

  // Handle item removal
  document.addEventListener('click', function(e) {
    if (e.target.classList.contains('remove-item')) {
      e.target.closest('.item-row').remove();
      updateItemRemoveButtons();
    }
  });

  // Request form submission
  const requestForm = document.getElementById('requestForm');
  if (requestForm) {
    requestForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const type = document.getElementById('requestType').value;
      const itemRows = document.querySelectorAll('#itemsList .item-row');
      const items = [];

      itemRows.forEach(row => {
        const name = row.querySelector('input[type="text"]').value.trim();
        const qty = parseInt(row.querySelector('input[type="number"]').value);
        if (name) {
          items.push({ name, qty });
        }
      });

      if (items.length === 0) {
        showToast('Please add at least one item', 'error');
        return;
      }

      const newRequest = {
        id: 'req-' + Date.now(),
        type,
        items,
        status: 'Pending',
        date: new Date().toISOString(),
        employeeEmail: currentUser.email
      };

      window.db.requests.push(newRequest);
      saveToStorage();

      showToast('Request submitted successfully!', 'success');
      const modal = bootstrap.Modal.getInstance(document.getElementById('requestModal'));
      modal.hide();
      requestForm.reset();
      document.getElementById('itemsList').innerHTML = `
        <div class="input-group mb-2 item-row">
          <input type="text" class="form-control" placeholder="Item Name" required>
          <input type="number" class="form-control" placeholder="Qty" min="1" value="1" required>
          <button type="button" class="btn btn-danger remove-item" style="display:none;">×</button>
        </div>
      `;

      if (document.getElementById('requestsList')) {
        renderRequestsList();
      }
    });
  }

  // Account modal form
  const accountForm = document.getElementById('accountForm');
  if (accountForm) {
    accountForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const firstName = document.getElementById('modalFirstName').value.trim();
      const lastName = document.getElementById('modalLastName').value.trim();
      const email = document.getElementById('modalEmail').value.trim().toLowerCase();
      const password = document.getElementById('modalPassword').value;
      const role = document.getElementById('modalRole').value;
      const verified = document.getElementById('modalVerified').checked;
      const editingId = accountForm.dataset.editingId;

      if (password && password.length < 6 && !editingId) {
        showToast('Password must be at least 6 characters', 'error');
        return;
      }

      if (editingId) {
        // Edit mode
        const account = window.db.accounts.find(acc => acc.id === editingId);
        if (account) {
          account.firstName = firstName;
          account.lastName = lastName;
          
          if (email !== account.email) {
            if (window.db.accounts.some(acc => acc.email === email && acc.id !== editingId)) {
              showToast('This email is already in use', 'error');
              return;
            }
            account.email = email;
          }

          if (password) {
            account.password = password;
          }

          account.role = role;
          account.verified = verified;
        }
      } else {
        // Check if email already exists
        if (window.db.accounts.some(acc => acc.email === email)) {
          showToast('This email is already registered', 'error');
          return;
        }

        // New account
        if (!password) {
          showToast('Password is required for new accounts', 'error');
          return;
        }

        const newAccount = {
          id: 'user-' + Date.now(),
          firstName,
          lastName,
          email,
          password,
          role,
          verified,
          createdAt: new Date().toISOString()
        };

        window.db.accounts.push(newAccount);
      }

      saveToStorage();
      showToast('Account saved successfully!', 'success');

      const modal = bootstrap.Modal.getInstance(document.getElementById('accountModal'));
      modal.hide();
      accountForm.reset();
      delete accountForm.dataset.editingId;
      document.getElementById('accountModalLabel').textContent = 'Add/Edit Account';
      document.getElementById('modalPassword').required = true;

      renderAccountsList();
    });
  }

  // Employee modal form
  const employeeForm = document.getElementById('employeeForm');
  if (employeeForm) {
    employeeForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const empId = document.getElementById('modalEmployeeId').value.trim();
      const empEmail = document.getElementById('modalEmployeeEmail').value.trim().toLowerCase();
      const position = document.getElementById('modalPosition').value.trim();
      const deptId = document.getElementById('modalDepartment').value;
      const hireDate = document.getElementById('modalHireDate').value;
      const editingId = employeeForm.dataset.editingId;

      // Verify account exists
      const account = window.db.accounts.find(acc => acc.email === empEmail);
      if (!account) {
        showToast('No account found with this email', 'error');
        return;
      }

      if (editingId) {
        // Edit mode
        const employee = window.db.employees.find(emp => emp.id === editingId);
        if (employee) {
          employee.employeeId = empId;
          employee.userEmail = empEmail;
          employee.position = position;
          employee.departmentId = deptId;
          employee.hireDate = hireDate;
        }
      } else {
        // New employee
        const newEmployee = {
          id: 'emp-' + Date.now(),
          employeeId: empId,
          userEmail: empEmail,
          position,
          departmentId: deptId,
          hireDate
        };

        window.db.employees.push(newEmployee);
      }

      saveToStorage();
      showToast('Employee saved successfully!', 'success');

      const modal = bootstrap.Modal.getInstance(document.getElementById('employeeModal'));
      modal.hide();
      employeeForm.reset();
      delete employeeForm.dataset.editingId;
      document.getElementById('employeeModalLabel').textContent = 'Add/Edit Employee';

      renderEmployeesTable();
    });
  }

  // Department modal form
  const departmentForm = document.getElementById('departmentForm');
  if (departmentForm) {
    departmentForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const deptName = document.getElementById('modalDepartmentName').value.trim();
      const deptDesc = document.getElementById('modalDepartmentDesc').value.trim();
      const editingId = departmentForm.dataset.editingId;

      if (editingId) {
        // Edit mode
        const dept = window.db.departments.find(d => d.id === editingId);
        if (dept) {
          dept.name = deptName;
          dept.description = deptDesc;
        }
      } else {
        // New department
        const newDepartment = {
          id: 'dept-' + Date.now(),
          name: deptName,
          description: deptDesc
        };

        window.db.departments.push(newDepartment);
      }

      saveToStorage();
      showToast('Department saved successfully!', 'success');

      const modal = bootstrap.Modal.getInstance(document.getElementById('departmentModal'));
      modal.hide();
      departmentForm.reset();
      delete departmentForm.dataset.editingId;
      document.getElementById('departmentModalLabel').textContent = 'Add/Edit Department';

      renderDepartmentsList();
    });
  }
});

// ============================================
// RENDERING FUNCTIONS
// ============================================

function renderProfile() {
  const profileContent = document.getElementById('profileContent');
  if (!profileContent) {
    console.warn('profileContent element not found');
    return;
  }
  
  if (!currentUser) return;

  const role = currentUser.role === 'admin' ? 'Administrator' : 'User';
  const initials = (currentUser.firstName.charAt(0) + currentUser.lastName.charAt(0)).toUpperCase();
  const verificationStatus = currentUser.verified ? '✅ Verified' : '⏳ Pending Verification';
  const memberSince = new Date(currentUser.createdAt).toLocaleDateString();

  profileContent.innerHTML = `
    <div class="profile-header">
      <div class="avatar-circle">${initials}</div>
      <div class="profile-info">
        <h3>${currentUser.firstName} ${currentUser.lastName}</h3>
        <span class="profile-role">${role}</span>
      </div>
    </div>

    <div class="profile-fields">
      <div class="profile-field">
        <div class="profile-field-icon">
          <i class="fas fa-user"></i>
        </div>
        <div class="profile-field-content">
          <div class="profile-field-label">Full Name</div>
          <div class="profile-field-value">${currentUser.firstName} ${currentUser.lastName}</div>
        </div>
      </div>

      <div class="profile-field">
        <div class="profile-field-icon">
          <i class="fas fa-envelope"></i>
        </div>
        <div class="profile-field-content">
          <div class="profile-field-label">Email Address</div>
          <div class="profile-field-value">${currentUser.email}</div>
        </div>
      </div>

      <div class="profile-field">
        <div class="profile-field-icon">
          <i class="fas fa-crown"></i>
        </div>
        <div class="profile-field-content">
          <div class="profile-field-label">Account Role</div>
          <div class="profile-field-value">${role}</div>
        </div>
      </div>

      <div class="profile-field">
        <div class="profile-field-icon">
          <i class="fas fa-check-circle"></i>
        </div>
        <div class="profile-field-content">
          <div class="profile-field-label">Verification Status</div>
          <div class="profile-field-value">${verificationStatus}</div>
        </div>
      </div>

      <div class="profile-field">
        <div class="profile-field-icon">
          <i class="fas fa-calendar"></i>
        </div>
        <div class="profile-field-content">
          <div class="profile-field-label">Member Since</div>
          <div class="profile-field-value">${memberSince}</div>
        </div>
      </div>
    </div>
  `;
}

function renderAccountsList() {
  const accountsTable = document.getElementById('accountsTable');
  if (!accountsTable) {
    console.warn('accountsTable element not found');
    return;
  }
  
  const accounts = window.db.accounts;

  let html = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
      <div></div>
      <button class="btn btn-primary" style="background-color: #0052cc;" onclick="openAccountModal()">
        <i class="fas fa-plus"></i> Add Account
      </button>
    </div>
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>NAME</th>
            <th>EMAIL</th>
            <th>ROLE</th>
            <th>VERIFIED</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
  `;

  if (accounts.length === 0) {
    html += `<tr><td colspan="5" class="text-center text-muted py-4">No accounts found. Click "Add Account" to create one.</td></tr>`;
  } else  {
    accounts.forEach(account => {
      const verified = account.verified ? '<i class="fas fa-check" style="color: #28a745;"></i>' : '<i class="fas fa-times" style="color: #dc3545;"></i>';
      const roleBadge = `<span style="background-color: #e8d5f2; color: #800080; padding: 0.35rem 0.75rem; border-radius: 4px; font-size: 0.85rem; font-weight: 600;">${account.role}</span>`;
      html += `
        <tr>
          <td>${account.firstName} ${account.lastName}</td>
          <td>${account.email}</td>
          <td>${roleBadge}</td>
          <td>${verified}</td>
          <td>
            <button class="btn btn-link" onclick="openAccountModal('${account.id}')" title="Edit"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#5985E1"><path d="m490-527 37 37 217-217-37-37-217 217ZM200-200h37l233-233-37-37-233 233v37Zm355-205L405-555l167-167-29-29-219 219-56-56 218-219q24-24 56.5-24t56.5 24l29 29 50-50q12-12 28.5-12t28.5 12l93 93q12 12 12 28.5T828-678L555-405ZM270-120H120v-150l285-285 150 150-285 285Z"/></svg></button>
            <button class="btn btn-link" onclick="resetPassword('${account.id}')" title="Reset Password"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#EAC452"><path d="M443.5-736.5Q467-760 500-760t56.5 23.5Q580-713 580-680t-23.5 56.5Q533-600 500-600t-56.5-23.5Q420-647 420-680t23.5-56.5ZM500 0 320-180l60-80-60-80 60-85v-47q-54-32-87-86.5T260-680q0-100 70-170t170-70q100 0 170 70t70 170q0 67-33 121.5T620-472v352L500 0ZM340-680q0 56 34 98.5t86 56.5v125l-41 58 61 82-55 71 75 75 40-40v-371q52-14 86-56.5t34-98.5q0-66-47-113t-113-47q-66 0-113 47t-47 113Z"/></svg></button>
            <button class="btn btn-link" onclick="deleteAccount('${account.id}')" title="Delete"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#992B15"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/></svg></i>
        </tr>
      `;
    });
  }

  html += `
        </tbody>
      </table>
    </div>
  `;

  accountsTable.innerHTML = html;
}

function renderEmployeesTable() {
  console.log('renderEmployeesTable called');
  const employeesTable = document.getElementById('employeesTable');
  console.log('employeesTable element:', employeesTable);
  
  if (!employeesTable) {
    console.warn('employeesTable element not found');
    return;
  }
  
  const employees = window.db.employees;
  console.log('employees data:', employees);

  let html = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
      <div></div>
      <button class="btn btn-primary" style="background-color: #0052cc;" onclick="openEmployeeModal()">
        <i class="fas fa-plus"></i> Add Employee
      </button>
    </div>
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>EMPLOYEE ID</th>
            <th>EMAIL</th>
            <th>POSITION</th>
            <th>DEPARTMENT</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
  `;

  if (employees.length === 0) {
    html += `<tr><td colspan="5" class="text-center text-muted py-4">No employees found. Click "Add Employee" to create one.</td></tr>`;
  } else {
    employees.forEach(employee => {
      const dept = window.db.departments.find(d => d.id === employee.departmentId);
      const deptName = dept ? dept.name : 'N/A';

      html += `
        <tr>
          <td>${employee.employeeId}</td>
          <td>${employee.userEmail}</td>
          <td>${employee.position}</td>
          <td>${deptName}</td>
          <td>
            <button class="btn btn-link" onclick="openEmployeeModal('${employee.id}')" title="Edit"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#5985E1"><path d="m490-527 37 37 217-217-37-37-217 217ZM200-200h37l233-233-37-37-233 233v37Zm355-205L405-555l167-167-29-29-219 219-56-56 218-219q24-24 56.5-24t56.5 24l29 29 50-50q12-12 28.5-12t28.5 12l93 93q12 12 12 28.5T828-678L555-405ZM270-120H120v-150l285-285 150 150-285 285Z"/></svg></button>
            <button class="btn btn-link" onclick="deleteEmployee('${employee.id}')" title="Delete"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#992B15"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/></svg></i></button>
          </td>
        </tr>
      `;
    });
  }

  html += `
        </tbody>
      </table>
    </div>
  `;

  console.log('Setting innerHTML, html length:', html.length);
  employeesTable.innerHTML = html;
  console.log('renderEmployeesTable complete');
}

function renderDepartmentsList() {
  console.log('renderDepartmentsList called');
  const departmentsList = document.getElementById('departmentsList');
  console.log('departmentsList element:', departmentsList);
  
  if (!departmentsList) {
    console.warn('departmentsList element not found');
    return;
  }
  
  const departments = window.db.departments;
  console.log('departments data:', departments);

  let html = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
      <div></div>
      <button class="btn btn-primary" style="background-color: #0052cc;" onclick="openDepartmentModal()">
        <i class="fas fa-plus"></i> Add Department
      </button>
    </div>
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>NAME</th>
            <th>DESCRIPTION</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
  `;

  if (departments.length === 0) {
    html += `<tr><td colspan="3" class="text-center text-muted py-4">No departments found. Click "Add Department" to create one.</td></tr>`;
  } else {
    departments.forEach(dept => {
      html += `
        <tr>
          <td>${dept.name}</td>
          <td>${dept.description}</td>
          <td>
            <button class="btn btn-link" onclick="openDepartmentModal('${dept.id}')" title="Edit"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#5985E1"><path d="m490-527 37 37 217-217-37-37-217 217ZM200-200h37l233-233-37-37-233 233v37Zm355-205L405-555l167-167-29-29-219 219-56-56 218-219q24-24 56.5-24t56.5 24l29 29 50-50q12-12 28.5-12t28.5 12l93 93q12 12 12 28.5T828-678L555-405ZM270-120H120v-150l285-285 150 150-285 285Z"/></svg></button>
            <button class="btn btn-link" onclick="deleteDepartment('${dept.id}')" title="Delete"><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#992B15"><path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/></svg></i></button>
          </td>
        </tr>
      `;
    });
  }

  html += `
        </tbody>
      </table>
    </div>
  `;

  console.log('Setting innerHTML, html length:', html.length);
  departmentsList.innerHTML = html;
  console.log('renderDepartmentsList complete');
}

function renderRequestsList() {
  const requestsList = document.getElementById('requestsList');
  if (!requestsList) {
    console.warn('requestsList element not found');
    return;
  }
  
  const userRequests = window.db.requests.filter(req => req.employeeEmail === currentUser.email);

  if (userRequests.length === 0) {
    requestsList.innerHTML = '<p class="text-muted">No requests submitted yet.</p>';
    return;
  }

  let html = '';

  userRequests.forEach(request => {
    const statusClass = `badge-${request.status.toLowerCase()}`;
    const itemsHtml = request.items.map(item => `
      <li>${item.name} (Qty: ${item.qty})</li>
    `).join('');

    html += `
      <div class="request-card">
        <div style="display: flex; justify-content: space-between; align-items: start;">
          <div>
            <h5>${request.type}</h5>
            <p class="text-muted">${new Date(request.date).toLocaleDateString()}</p>
            <strong>Items:</strong>
            <ul style="margin-bottom: 1rem; padding-left: 1.25rem;">
              ${itemsHtml}
            </ul>
          </div>
          <span class="badge ${statusClass}">${request.status}</span>
        </div>
      </div>
    `;
  });

  requestsList.innerHTML = html;
}

// ============================================
// MODAL FUNCTIONS
// ============================================

function openAccountModal(accountId = null) {
  const accountForm = document.getElementById('accountForm');
  const accountModal = new bootstrap.Modal(document.getElementById('accountModal'));

  if (accountId) {
    // Edit mode
    const account = window.db.accounts.find(acc => acc.id === accountId);
    if (account) {
      document.getElementById('modalFirstName').value = account.firstName;
      document.getElementById('modalLastName').value = account.lastName;
      document.getElementById('modalEmail').value = account.email;
      document.getElementById('modalPassword').value = '';
      document.getElementById('modalPassword').required = false;
      document.getElementById('modalRole').value = account.role;
      document.getElementById('modalVerified').checked = account.verified;
      document.getElementById('accountModalLabel').textContent = 'Edit Account';
      accountForm.dataset.editingId = accountId;
    }
  } else {
    // Add mode
    accountForm.reset();
    document.getElementById('accountModalLabel').textContent = 'Add Account';
    document.getElementById('modalPassword').required = true;
    delete accountForm.dataset.editingId;
  }

  accountModal.show();
}

function openEmployeeModal(employeeId = null) {
  const employeeForm = document.getElementById('employeeForm');
  const employeeModal = new bootstrap.Modal(document.getElementById('employeeModal'));

  // Populate department dropdown
  const deptSelect = document.getElementById('modalDepartment');
  deptSelect.innerHTML = '<option value="">-- Select Department --</option>';
  window.db.departments.forEach(dept => {
    const option = document.createElement('option');
    option.value = dept.id;
    option.textContent = dept.name;
    deptSelect.appendChild(option);
  });

  // Populate user email dropdown
  const emailSelect = document.getElementById('modalEmployeeEmail');
  emailSelect.innerHTML = '<option value="">-- Select a user --</option>';
  window.db.accounts.forEach(account => {
    const option = document.createElement('option');
    option.value = account.email;
    option.textContent = `${account.firstName} ${account.lastName} (${account.email})`;
    emailSelect.appendChild(option);
  });

  if (employeeId) {
    // Edit mode
    const employee = window.db.employees.find(emp => emp.id === employeeId);
    if (employee) {
      document.getElementById('modalEmployeeId').value = employee.employeeId;
      document.getElementById('modalEmployeeEmail').value = employee.userEmail;
      document.getElementById('modalPosition').value = employee.position;
      document.getElementById('modalDepartment').value = employee.departmentId;
      document.getElementById('modalHireDate').value = employee.hireDate;
      document.getElementById('employeeModalLabel').textContent = 'Edit Employee';
      employeeForm.dataset.editingId = employeeId;
    }
  } else {
    // Add mode
    employeeForm.reset();
    document.getElementById('employeeModalLabel').textContent = 'Add Employee';
    delete employeeForm.dataset.editingId;
  }

  employeeModal.show();
}

function openDepartmentModal(departmentId = null) {
  const departmentForm = document.getElementById('departmentForm');
  const departmentModal = new bootstrap.Modal(document.getElementById('departmentModal'));

  if (departmentId) {
    // Edit mode
    const dept = window.db.departments.find(d => d.id === departmentId);
    if (dept) {
      document.getElementById('modalDepartmentName').value = dept.name;
      document.getElementById('modalDepartmentDesc').value = dept.description;
      document.getElementById('departmentModalLabel').textContent = 'Edit Department';
      departmentForm.dataset.editingId = departmentId;
    }
  } else {
    // Add mode
    departmentForm.reset();
    document.getElementById('departmentModalLabel').textContent = 'Add Department';
    delete departmentForm.dataset.editingId;
  }

  departmentModal.show();
}

function resetPassword(accountId) {
  const account = window.db.accounts.find(acc => acc.id === accountId);
  if (!account) return;

  const newPassword = prompt(`Reset password for ${account.email}. Enter new password (min 6 chars):`);

  if (newPassword === null) return; // Cancelled

  if (newPassword.length < 6) {
    showToast('Password must be at least 6 characters', 'error');
    return;
  }

  account.password = newPassword;
  saveToStorage();
  showToast(`Password reset for ${account.email}`, 'success');
}

function deleteAccount(accountId) {
  const account = window.db.accounts.find(acc => acc.id === accountId);
  if (!account) return;

  // Prevent self-deletion
  if (currentUser && currentUser.id === accountId) {
    showToast('You cannot delete your own account', 'error');
    return;
  }

  if (confirm(`Delete account for ${account.email}?`)) {
    window.db.accounts = window.db.accounts.filter(acc => acc.id !== accountId);
    saveToStorage();
    showToast('Account deleted', 'success');
    renderAccountsList();
  }
}

function deleteEmployee(employeeId) {
  const employee = window.db.employees.find(emp => emp.id === employeeId);
  if (!employee) return;

  if (confirm(`Delete employee ${employee.employeeId}?`)) {
    window.db.employees = window.db.employees.filter(emp => emp.id !== employeeId);
    saveToStorage();
    showToast('Employee deleted', 'success');
    renderEmployeesTable();
  }
}

function deleteDepartment(departmentId) {
  const dept = window.db.departments.find(d => d.id === departmentId);
  if (!dept) return;

  // Check if department has employees
  const deptEmployees = window.db.employees.filter(emp => emp.departmentId === departmentId);
  if (deptEmployees.length > 0) {
    showToast(`Cannot delete department with ${deptEmployees.length} employee(s)`, 'error');
    return;
  }

  if (confirm(`Delete department "${dept.name}"?`)) {
    window.db.departments = window.db.departments.filter(d => d.id !== departmentId);
    saveToStorage();
    showToast('Department deleted', 'success');
    renderDepartmentsList();
  }
}

function updateItemRemoveButtons() {
  const itemRows = document.querySelectorAll('#itemsList .item-row');
  itemRows.forEach((row, index) => {
    const removeBtn = row.querySelector('.remove-item');
    if (itemRows.length > 1) {
      removeBtn.style.display = 'block';
    } else {
      removeBtn.style.display = 'none';
    }
  });
}
