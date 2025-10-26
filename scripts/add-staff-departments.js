const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'demo.db');
const db = new Database(dbPath);

try {
  console.log('🔧 Setting up staff departments...');
  
  // First check if department column exists
  const columns = db.prepare('PRAGMA table_info(users)').all();
  const departmentExists = columns.find(col => col.name === 'department');
  
  if (!departmentExists) {
    console.log('📋 Adding department column to users table...');
    db.prepare('ALTER TABLE users ADD COLUMN department TEXT').run();
  }
  
  // Update existing staff user to have a department
  const updateExistingStaff = db.prepare(`
    UPDATE users 
    SET department = 'Customer Service', updated_at = datetime('now')
    WHERE email = 'staffuser@railmadad.com'
  `);
  
  const updated = updateExistingStaff.run();
  console.log(`✅ Updated existing staff user: ${updated.changes} rows affected`);
  
  // Create additional staff members for different departments
  const departments = [
    'Food & Catering',
    'Security', 
    'Technical Support'
  ];
  
  const staffMembers = [
    {
      email: 'foodstaff@railmadad.com',
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '+91-9876543211',
      department: 'Food & Catering'
    },
    {
      email: 'securitystaff@railmadad.com',
      firstName: 'Rohit',
      lastName: 'Singh',
      phone: '+91-9876543212',
      department: 'Security'
    },
    {
      email: 'techstaff@railmadad.com',
      firstName: 'Amit',
      lastName: 'Kumar',
      phone: '+91-9876543213',
      department: 'Technical Support'
    }
  ];
  
  const hashedPassword = bcrypt.hashSync('password123', 10);
  
  const insertStaff = db.prepare(`
    INSERT OR IGNORE INTO users (
      email, password, first_name, last_name, phone, role, department, is_active, email_verified, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'staff', ?, 1, 1, datetime('now'), datetime('now'))
  `);
  
  let staffCreated = 0;
  for (const staff of staffMembers) {
    try {
      const result = insertStaff.run(
        staff.email,
        hashedPassword,
        staff.firstName,
        staff.lastName,
        staff.phone,
        staff.department
      );
      if (result.changes > 0) {
        staffCreated++;
        console.log(`👤 Created ${staff.firstName} ${staff.lastName} - ${staff.department}`);
      }
    } catch (error) {
      console.log(`⚠️  Staff ${staff.email} might already exist`);
    }
  }
  
  console.log(`\n🎉 Setup complete!`);
  console.log(`   Created ${staffCreated} new staff members`);
  console.log(`   Updated 1 existing staff member`);
  
  // Verify the results
  const allStaff = db.prepare(`
    SELECT first_name, last_name, email, department 
    FROM users 
    WHERE role = 'staff' AND department IS NOT NULL
    ORDER BY department, first_name
  `).all();
  
  console.log('\n📊 Current staff by department:');
  const deptGroups = allStaff.reduce((acc, staff) => {
    if (!acc[staff.department]) acc[staff.department] = [];
    acc[staff.department].push(staff);
    return acc;
  }, {});
  
  Object.entries(deptGroups).forEach(([dept, staff]) => {
    console.log(`\n  ${dept}:`);
    staff.forEach(s => console.log(`    - ${s.first_name} ${s.last_name} (${s.email})`));
  });

} catch (error) {
  console.error('❌ Error setting up staff departments:', error);
} finally {
  db.close();
}