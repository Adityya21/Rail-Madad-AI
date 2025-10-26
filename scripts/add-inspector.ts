import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

async function addInspector() {
  console.log('🔍 Adding inspector user...');
  
  try {
    // Check if inspector already exists
    const existingInspector = await db
      .select()
      .from(users)
      .where(eq(users.email, 'inspector@railmadad.com'))
      .limit(1);

    if (existingInspector.length > 0) {
      console.log('⏭️  Inspector user already exists: inspector@railmadad.com');
      return existingInspector[0];
    }

    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 12);

    // Create inspector user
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
    console.log('🔑 Login with: inspector@railmadad.com / password123');

    return inspectorUser;
    
  } catch (error) {
    console.error('❌ Error creating inspector user:', error);
    throw error;
  }
}

if (require.main === module) {
  addInspector()
    .then(() => {
      console.log('🎉 Inspector user setup completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Inspector user setup failed:', error);
      process.exit(1);
    });
}

export { addInspector };