const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');

const db = new Database('./demo.db');

// Define departments and their categories
const departments = [
  {
    name: 'Operations',
    description: 'Handles train operations, delays, and scheduling issues',
    categories: ['delay', 'technical', 'booking']
  },
  {
    name: 'Maintenance',
    description: 'Manages cleanliness, facilities, and infrastructure issues',
    categories: ['cleanliness', 'facilities']
  },
  {
    name: 'Customer Service',
    description: 'Handles general inquiries, staff behavior, and customer support',
    categories: ['staff_behavior', 'other']
  },
  {
    name: 'Food Services',
    description: 'Manages food quality and catering services',
    categories: ['food_quality']
  },
  {
    name: 'Security',
    description: 'Handles security concerns and safety issues',
    categories: ['security']
  },
  {
    name: 'Finance',
    description: 'Manages refunds, payments, and financial matters',
    categories: ['refund']
  }
];

try {
  console.log('Checking existing departments...');
  
  // Check if departments table exists and has data
  const existingDepts = db.prepare("SELECT * FROM departments").all();
  console.log(`Found ${existingDepts.length} existing departments`);
  
  if (existingDepts.length === 0) {
    console.log('Initializing departments...');
    
    const insertDept = db.prepare(`
      INSERT INTO departments (id, name, description, is_active, created_at, updated_at)
      VALUES (?, ?, ?, 1, ?, ?)
    `);
    
    const now = new Date().toISOString();
    
    departments.forEach(dept => {
      const id = uuidv4();
      insertDept.run(id, dept.name, dept.description, now, now);
      console.log(`✓ Created department: ${dept.name}`);
    });
    
    console.log('\n✓ All departments initialized successfully');
  } else {
    console.log('Departments already exist:');
    existingDepts.forEach(dept => {
      console.log(`- ${dept.name}: ${dept.description}`);
    });
  }
  
  // Show final departments list
  const allDepts = db.prepare("SELECT * FROM departments WHERE is_active = 1").all();
  console.log(`\nTotal active departments: ${allDepts.length}`);
  
} catch (error) {
  console.error('Error initializing departments:', error);
} finally {
  db.close();
}