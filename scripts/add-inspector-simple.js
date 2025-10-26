const sqlite3 = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function addInspector() {
  console.log('🔍 Adding inspector user...');
  
  try {
    // Open database
    const db = sqlite3('./sqlite.db');
    
    // Check if inspector already exists
    const existing = db.prepare('SELECT * FROM users WHERE email = ?').get('inspector@railmadad.com');
    
    if (existing) {
      console.log('⏭️  Inspector user already exists: inspector@railmadad.com');
      console.log('🔑 Login with: inspector@railmadad.com / password123');
      db.close();
      return;
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash('password123', 12);
    
    // Create inspector user
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    
    db.prepare(`
      INSERT INTO users (id, email, password, first_name, last_name, phone, role, is_active, email_verified, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      'inspector@railmadad.com',
      hashedPassword,
      'Inspector',
      'General',
      '+91-9999888777',
      'staff',
      1, // true
      1, // true
      now,
      now
    );
    
    console.log('✅ Created inspector user: inspector@railmadad.com');
    console.log('🔑 Login with: inspector@railmadad.com / password123');
    console.log('🎉 Inspector user setup completed successfully');
    
    db.close();
    
  } catch (error) {
    console.error('❌ Error creating inspector user:', error);
    throw error;
  }
}

addInspector()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('💥 Inspector user setup failed:', error);
    process.exit(1);
  });
