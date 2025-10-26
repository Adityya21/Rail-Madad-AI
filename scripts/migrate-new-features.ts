import { db } from '../db';
import { inspectionChecklists, inspectionReports, taskAssignments, departments } from '../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { defaultChecklists } from '../app/api/inspection/checklists/route';

async function migrateTables() {
  try {
    console.log('🚀 Starting migration for new inspection and task features...');

    // The tables should be created automatically by the schema changes
    // Let's create some default inspection checklists for each department

    // First, get all active departments
    const activeDepartments = await db
      .select()
      .from(departments)
      .where(eq(departments.isActive, true));

    console.log(`📋 Found ${activeDepartments.length} active departments`);

    // Create default checklists for each department based on common categories
    for (const department of activeDepartments) {
      const departmentName = department.name.toLowerCase();
      
      // Map department names to checklist categories
      let category: string;
      let items: any[];

      if (departmentName.includes('clean')) {
        category = 'cleanliness';
        items = defaultChecklists.cleanliness;
      } else if (departmentName.includes('food') || departmentName.includes('catering')) {
        category = 'food_quality';
        items = defaultChecklists.food_quality;
      } else if (departmentName.includes('security')) {
        category = 'security';
        items = defaultChecklists.security;
      } else if (departmentName.includes('technical')) {
        category = 'technical';
        items = defaultChecklists.technical;
      } else if (departmentName.includes('customer') || departmentName.includes('service')) {
        category = 'staff_behavior';
        items = defaultChecklists.staff_behavior;
      } else {
        category = 'facilities';
        items = defaultChecklists.facilities;
      }

      // Check if checklist already exists for this department and category
      const existingChecklist = await db
        .select()
        .from(inspectionChecklists)
        .where(and(
          eq(inspectionChecklists.departmentId, department.id),
          eq(inspectionChecklists.category, category as any)
        ))
        .limit(1);

      if (existingChecklist.length === 0) {
        await db.insert(inspectionChecklists).values({
          departmentId: department.id,
          name: `${department.name} - ${category.replace('_', ' ').toUpperCase()} Inspection`,
          description: `Standard inspection checklist for ${category.replace('_', ' ')} in ${department.name} department`,
          category: category as any,
          checklistItems: JSON.stringify(items),
        });

        console.log(`✅ Created checklist for ${department.name} - ${category}`);
      } else {
        console.log(`⏭️  Checklist already exists for ${department.name} - ${category}`);
      }
    }

    console.log('✅ Migration completed successfully!');
    
    // Print summary
    const totalChecklists = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(inspectionChecklists);
    console.log(`📊 Total inspection checklists: ${totalChecklists[0].count}`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run migration if this script is executed directly
if (require.main === module) {
  migrateTables()
    .then(() => {
      console.log('🎉 Migration script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration script failed:', error);
      process.exit(1);
    });
}

export { migrateTables };