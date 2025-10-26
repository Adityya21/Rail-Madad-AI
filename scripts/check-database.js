const Database = require('better-sqlite3');

const db = new Database('./demo.db');

try {
  // Check current schema for complaints table
  console.log('Current complaints table schema:');
  const schema = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='complaints'").get();
  console.log(schema?.sql || 'Table not found');

  // Check if coach_number and berth_number columns exist
  const columns = db.prepare("PRAGMA table_info(complaints)").all();
  console.log('\nCurrent columns in complaints table:');
  columns.forEach(col => console.log(`- ${col.name} (${col.type})`));

  const hasCoachNumber = columns.some(col => col.name === 'coach_number');
  const hasBerthNumber = columns.some(col => col.name === 'berth_number');
  const hasPassengerPhone = columns.some(col => col.name === 'passenger_phone');

  console.log(`\nMissing columns:`);
  if (!hasCoachNumber) console.log('- coach_number');
  if (!hasBerthNumber) console.log('- berth_number');
  if (!hasPassengerPhone) console.log('- passenger_phone');

  // Add missing columns if they don't exist
  if (!hasCoachNumber) {
    console.log('\nAdding coach_number column...');
    db.exec("ALTER TABLE complaints ADD COLUMN coach_number TEXT");
    console.log('✓ Added coach_number column');
  }

  if (!hasBerthNumber) {
    console.log('\nAdding berth_number column...');
    db.exec("ALTER TABLE complaints ADD COLUMN berth_number TEXT");
    console.log('✓ Added berth_number column');
  }

  if (!hasPassengerPhone) {
    console.log('\nAdding passenger_phone column...');
    db.exec("ALTER TABLE complaints ADD COLUMN passenger_phone TEXT");
    console.log('✓ Added passenger_phone column');
  }

  if (hasCoachNumber && hasBerthNumber && hasPassengerPhone) {
    console.log('\n✓ All required columns are present');
  } else {
    console.log('\n✓ Database schema updated successfully');
  }

} catch (error) {
  console.error('Error checking/updating database:', error);
} finally {
  db.close();
}