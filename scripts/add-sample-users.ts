import { db } from '../db';
import { users, departmentStaff, departments } from '../db/schema';
import bcrypt from 'bcryptjs';

async function addSampleUsers() {
  console.log('👥 Adding sample users for testing...');
  
  try {
    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 12);

    // Create admin user
    const [adminUser] = await db.insert(users).values({
      email: 'admin@railmadad.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      phone: '+91-9999999999',
      role: 'admin',
      isActive: true,
      emailVerified: true,
    }).returning();
    console.log('✅ Created admin user: admin@railmadad.com');

    // Create passenger user
    const [passengerUser] = await db.insert(users).values({
      email: 'passenger@railmadad.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Passenger',
      phone: '+91-9876543210',
      role: 'passenger',
      isActive: true,
      emailVerified: true,
    }).returning();
    console.log('✅ Created passenger user: passenger@railmadad.com');

    // Create dedicated inspector user
    const [inspectorUser] = await db.insert(users).values({
      email: 'inspector@railmadad.com',
      password: hashedPassword,
      firstName: 'Inspector',
      lastName: 'General',
      phone: '+91-9999888777',
      role: 'staff', // Inspector has staff role but special email
      isActive: true,
      emailVerified: true,
    }).returning();
    console.log('✅ Created inspector user: inspector@railmadad.com');

    // Get departments for staff assignment
    const departmentsList = await db.select().from(departments);
    
    // Create staff users for each department
    const staffUsers = [];
    
    const staffData = [
      { firstName: 'Alice', lastName: 'Johnson', email: 'staff1@railmadad.com', department: 'Customer Service' },
      { firstName: 'Bob', lastName: 'Wilson', email: 'staff2@railmadad.com', department: 'Technical Support' },
      { firstName: 'Carol', lastName: 'Davis', email: 'staff3@railmadad.com', department: 'Food & Catering' },
      { firstName: 'David', lastName: 'Brown', email: 'staff4@railmadad.com', department: 'Security' },
    ];

    for (const staffInfo of staffData) {
      const [staffUser] = await db.insert(users).values({
        email: staffInfo.email,
        password: hashedPassword,
        firstName: staffInfo.firstName,
        lastName: staffInfo.lastName,
        phone: `+91-98765432${Math.floor(Math.random() * 90) + 10}`,
        role: 'staff',
        isActive: true,
        emailVerified: true,
      }).returning();

      // Find the department and assign staff
      const department = departmentsList.find(d => d.name === staffInfo.department);
      if (department) {
        await db.insert(departmentStaff).values({
          departmentId: department.id,
          userId: staffUser.id,
          isActive: true,
        });
        console.log(`✅ Created staff user: ${staffInfo.email} (${staffInfo.department})`);
      }
      
      staffUsers.push(staffUser);
    }

    console.log('🎉 Sample users created successfully!');
    console.log('\n📝 Login Credentials (password for all: password123):');
    console.log('👑 Admin: admin@railmadad.com');
    console.log('👤 Passenger: passenger@railmadad.com');
    console.log('🔍 Inspector: inspector@railmadad.com (All Departments)');
    console.log('👷 Staff 1: staff1@railmadad.com (Customer Service)');
    console.log('👷 Staff 2: staff2@railmadad.com (Technical Support)');
    console.log('👷 Staff 3: staff3@railmadad.com (Food & Catering)');
    console.log('👷 Staff 4: staff4@railmadad.com (Security)');

    return { adminUser, passengerUser, staffUsers };
    
  } catch (error) {
    console.error('❌ Error creating sample users:', error);
    throw error;
  }
}

if (require.main === module) {
  addSampleUsers()
    .then(() => {
      console.log('🎉 User creation completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 User creation failed:', error);
      process.exit(1);
    });
}

export { addSampleUsers };