import { db } from '../db';
import { inspectionChecklists, departments } from '../db/schema';
import { eq } from 'drizzle-orm';

// Default checklist templates
const checklistTemplates = {
  cleanliness: {
    name: "Cleanliness Inspection Checklist",
    items: [
      {
        id: "clean_1",
        criterion: "Overall cleanliness of the area",
        description: "Check if the area is properly cleaned and maintained",
        weight: 8,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "clean_2", 
        criterion: "Restroom cleanliness and supplies",
        description: "Check restroom cleanliness and availability of supplies",
        weight: 9,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "clean_3",
        criterion: "Garbage disposal and waste management",
        description: "Proper waste disposal and cleanliness of garbage areas",
        weight: 7,
        evaluationType: "boolean",
        required: true,
      },
      {
        id: "clean_4",
        criterion: "Floor and surface cleanliness",
        description: "Check floors, walls, and surfaces for cleanliness",
        weight: 6,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
    ],
  },
  food_quality: {
    name: "Food Quality & Safety Inspection",
    items: [
      {
        id: "food_1",
        criterion: "Food hygiene and safety standards",
        description: "Check food preparation hygiene and safety protocols",
        weight: 10,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "food_2",
        criterion: "Food temperature and freshness",
        description: "Verify proper food storage temperature and freshness",
        weight: 9,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "food_3",
        criterion: "Staff food handling practices",
        description: "Check if staff follow proper food handling procedures",
        weight: 8,
        evaluationType: "boolean",
        required: true,
      },
    ],
  },
  staff_behavior: {
    name: "Staff Behavior & Service Quality",
    items: [
      {
        id: "staff_1",
        criterion: "Staff professionalism and courtesy",
        description: "Evaluate staff behavior and customer service quality",
        weight: 9,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "staff_2",
        criterion: "Response time to passenger queries",
        description: "Check how quickly staff respond to passenger needs",
        weight: 7,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "staff_3",
        criterion: "Uniform and appearance standards",
        description: "Verify staff uniform compliance and professional appearance",
        weight: 5,
        evaluationType: "boolean",
        required: true,
      },
    ],
  },
  security: {
    name: "Security & Safety Inspection",
    items: [
      {
        id: "sec_1",
        criterion: "Security personnel presence",
        description: "Check adequate security personnel deployment",
        weight: 10,
        evaluationType: "boolean",
        required: true,
      },
      {
        id: "sec_2",
        criterion: "Security equipment functionality",
        description: "Verify CCTV, alarms, and other security systems are working",
        weight: 8,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "sec_3",
        criterion: "Emergency response readiness",
        description: "Check emergency procedures and response capability",
        weight: 9,
        evaluationType: "boolean",
        required: true,
      },
    ],
  },
  facilities: {
    name: "Facilities & Infrastructure Inspection",
    items: [
      {
        id: "fac_1",
        criterion: "Infrastructure condition and maintenance",
        description: "Check condition of platforms, seating, and infrastructure",
        weight: 8,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "fac_2",
        criterion: "Accessibility features",
        description: "Verify accessibility for disabled passengers",
        weight: 7,
        evaluationType: "boolean",
        required: true,
      },
      {
        id: "fac_3",
        criterion: "Information display systems",
        description: "Check functionality of announcement systems and displays",
        weight: 6,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
    ],
  },
  technical: {
    name: "Technical Systems Inspection",
    items: [
      {
        id: "tech_1",
        criterion: "Equipment functionality",
        description: "Check all technical equipment is working properly",
        weight: 10,
        evaluationType: "scale",
        scaleMin: 1,
        scaleMax: 5,
        required: true,
      },
      {
        id: "tech_2",
        criterion: "Safety systems operational",
        description: "Verify all safety systems are operational",
        weight: 10,
        evaluationType: "boolean",
        required: true,
      },
      {
        id: "tech_3",
        criterion: "Maintenance schedules compliance",
        description: "Check if maintenance schedules are being followed",
        weight: 8,
        evaluationType: "boolean",
        required: true,
      },
    ],
  },
};

async function seedInspectionChecklists() {
  console.log('🌱 Seeding inspection checklists...');

  try {
    // Get all departments
    const departments_list = await db.select().from(departments).where(eq(departments.isActive, true));
    console.log(`Found ${departments_list.length} active departments`);

    for (const department of departments_list) {
      // Determine which checklist template to use based on department name
      let categoryKey: keyof typeof checklistTemplates;
      const deptName = department.name.toLowerCase();

      if (deptName.includes('clean')) {
        categoryKey = 'cleanliness';
      } else if (deptName.includes('food') || deptName.includes('catering')) {
        categoryKey = 'food_quality';
      } else if (deptName.includes('security')) {
        categoryKey = 'security';
      } else if (deptName.includes('technical')) {
        categoryKey = 'technical';
      } else if (deptName.includes('customer') || deptName.includes('service')) {
        categoryKey = 'staff_behavior';
      } else {
        categoryKey = 'facilities';
      }

      const template = checklistTemplates[categoryKey];

      // Check if checklist already exists
      const existingChecklist = await db
        .select()
        .from(inspectionChecklists)
        .where(eq(inspectionChecklists.departmentId, department.id))
        .limit(1);

      if (existingChecklist.length === 0) {
        // Create new checklist
        await db.insert(inspectionChecklists).values({
          departmentId: department.id,
          name: `${department.name} - ${template.name}`,
          description: `Standard inspection checklist for ${department.name} department`,
          category: categoryKey as any,
          checklistItems: JSON.stringify(template.items),
        });

        console.log(`✅ Created checklist for ${department.name} (${categoryKey})`);
      } else {
        console.log(`⏭️  Checklist already exists for ${department.name}`);
      }
    }

    console.log('✅ Inspection checklists seeded successfully!');

  } catch (error) {
    console.error('❌ Error seeding inspection checklists:', error);
    throw error;
  }
}

if (require.main === module) {
  seedInspectionChecklists()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export { seedInspectionChecklists };