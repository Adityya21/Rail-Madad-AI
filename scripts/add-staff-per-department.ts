import { db } from "../db";
import { users, departments, departmentStaff } from "../db/schema";
import { eq, and } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function run() {
  try {
    console.log("👥 Seeding staff users per department...");

    const deptNames = [
      "Customer Service",
      "Food & Catering",
      "Security",
      "Technical",
      "Cleanliness",
      "Operations",
    ];

    let allDepts = await db.select().from(departments);
    const getDeptId = async (target: string): Promise<string | null> => {
      // Try exact match
      let found = allDepts.find(d => d.name === target);
      if (found) return found.id;
      // Try alias: Technical -> Technical Support
      if (target === 'Technical') {
        found = allDepts.find(d => d.name === 'Technical Support');
        if (found) return found.id;
      }
      // If still not found, create department
      const [created] = await db.insert(departments).values({ name: target, description: `${target} department` }).returning();
      allDepts = await db.select().from(departments);
      console.log(`🏢 Created missing department: ${target}`);
      return created.id;
    };

    const staffDefs = [
      { dept: "Customer Service", email: "cs_staff@railmadad.com", firstName: "CS", lastName: "Staff" },
      { dept: "Food & Catering", email: "food_staff@railmadad.com", firstName: "Food", lastName: "Staff" },
      { dept: "Security", email: "security_staff@railmadad.com", firstName: "Security", lastName: "Staff" },
      { dept: "Technical", email: "tech_staff@railmadad.com", firstName: "Tech", lastName: "Staff" },
      { dept: "Cleanliness", email: "clean_staff@railmadad.com", firstName: "Clean", lastName: "Staff" },
      { dept: "Operations", email: "ops_staff@railmadad.com", firstName: "Ops", lastName: "Staff" },
    ];

    const passwordHash = await bcrypt.hash("staff123", 10);

    for (const s of staffDefs) {
      const deptId = await getDeptId(s.dept);
      if (!deptId) {
        console.log(`⚠️  Department not available: ${s.dept}. Skipping user ${s.email}`);
        continue;
      }

      // Ensure user exists
      const existing = await db.select().from(users).where(eq(users.email, s.email)).limit(1);
      let userId: string;
      if (existing.length === 0) {
        const [created] = await db.insert(users).values({
          email: s.email,
          password: passwordHash,
          firstName: s.firstName,
          lastName: s.lastName,
          role: "staff",
          isActive: true,
          emailVerified: true,
        }).returning();
        userId = created.id;
        console.log(`✅ Created staff user: ${s.email}`);
      } else {
        userId = existing[0].id;
        console.log(`ℹ️  Staff user exists: ${s.email}`);
      }

      // Ensure mapping exists
      const mapping = await db
        .select()
        .from(departmentStaff)
        .where(and(eq(departmentStaff.departmentId, deptId), eq(departmentStaff.userId, userId)))
        .limit(1);

      if (mapping.length === 0) {
        await db.insert(departmentStaff).values({ departmentId: deptId, userId, isActive: true });
        console.log(`🔗 Mapped ${s.email} to ${s.dept}`);
      } else {
        console.log(`🔗 Mapping exists for ${s.email} -> ${s.dept}`);
      }
    }

    console.log("🎉 Staff seeding completed.");
    process.exit(0);
  } catch (e) {
    console.error("❌ Error seeding staff:", e);
    process.exit(1);
  }
}

run();
