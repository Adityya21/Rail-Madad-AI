import { db } from '../db';
import { complaints, users, complaintAttachments, inspectionReports, taskAssignments } from '../db/schema';
import { eq, and } from 'drizzle-orm';

async function testEnhancedFeatures() {
  console.log('🧪 Testing Enhanced Rail Madad Features...\n');
  
  try {
    // 1. Test User Accounts
    console.log('1️⃣ Testing User Accounts Setup...');
    
    const testUsers = [
      'admin@railmadad.com',
      'passenger@railmadad.com', 
      'inspector@railmadad.com',
      'staff1@railmadad.com'
    ];
    
    for (const email of testUsers) {
      const user = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (user.length > 0) {
        console.log(`✅ ${user[0].role.toUpperCase()}: ${email} (${user[0].firstName} ${user[0].lastName})`);
      } else {
        console.log(`❌ Missing user: ${email}`);
      }
    }

    // 2. Test Complaints with Attachments
    console.log('\n2️⃣ Testing Complaint Visibility and Attachments...');
    
    const allComplaints = await db
      .select({
        id: complaints.id,
        title: complaints.title,
        status: complaints.status,
        userId: complaints.userId,
        assignedUserId: complaints.assignedUserId,
        userEmail: users.email,
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.userId, users.id));

    console.log(`📋 Total complaints in database: ${allComplaints.length}`);
    
    for (const complaint of allComplaints) {
      // Check attachments
      const attachments = await db
        .select()
        .from(complaintAttachments)
        .where(eq(complaintAttachments.complaintId, complaint.id));
        
      console.log(`   📄 Complaint: "${complaint.title}" (${complaint.status}) - ${attachments.length} attachments`);
      console.log(`      👤 User: ${complaint.userEmail} ${complaint.assignedUserId ? '| 👷 Assigned to staff' : '| 🆕 Unassigned'}`);
    }

    // 3. Test Task Assignments (Admin-Only Feature)
    console.log('\n3️⃣ Testing Task Assignment System...');
    
    const taskAssignmentCount = await db.select().from(taskAssignments);
    console.log(`📊 Total task assignments: ${taskAssignmentCount.length}`);
    
    if (taskAssignmentCount.length > 0) {
      for (const task of taskAssignmentCount) {
        console.log(`   📝 Task: ${task.taskDescription || 'N/A'} (${task.status})`);
        console.log(`      ⏰ Created: ${task.createdAt} ${task.completedAt ? '| ✅ Completed: ' + task.completedAt : ''}`);
      }
    }

    // 4. Test Inspection System
    console.log('\n4️⃣ Testing Inspection Tracking System...');
    
    const inspectionCount = await db.select().from(inspectionReports);
    console.log(`🔍 Total inspection reports: ${inspectionCount.length}`);
    
    if (inspectionCount.length > 0) {
      for (const inspection of inspectionCount) {
        console.log(`   📋 Inspection: Score ${inspection.overallScore}% (${inspection.status})`);
        console.log(`      🏆 Resolved: ${inspection.isComplaintResolved ? 'Yes' : 'No'} | ⏰ Created: ${inspection.createdAt}`);
      }
    }

    // 5. Test Complaint Status Distribution
    console.log('\n5️⃣ Testing Complaint Status Distribution...');
    
    const statusCounts: Record<string, number> = {};
    for (const complaint of allComplaints) {
      statusCounts[complaint.status] = (statusCounts[complaint.status] || 0) + 1;
    }
    
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`   📊 ${status.toUpperCase()}: ${count} complaints`);
    });

    // 6. Test Data Integrity
    console.log('\n6️⃣ Testing Data Integrity...');
    
    // Check for orphaned attachments
    const allAttachments = await db.select().from(complaintAttachments);
    console.log(`📆 Total attachments: ${allAttachments.length}`);
    
    let orphanedAttachments = 0;
    for (const attachment of allAttachments) {
      const complaintExists = allComplaints.find(c => c.id === attachment.complaintId);
      if (!complaintExists) {
        orphanedAttachments++;
      }
    }
    
    if (orphanedAttachments === 0) {
      console.log('✅ No orphaned attachments found');
    } else {
      console.log(`⚠️  Found ${orphanedAttachments} orphaned attachments`);
    }

    // 7. Test Role-Based Access
    console.log('\n7️⃣ Testing Role-Based Access Control...');
    
    const roleDistribution: Record<string, number> = {};
    const allUsers = await db.select().from(users);
    
    for (const user of allUsers) {
      roleDistribution[user.role] = (roleDistribution[user.role] || 0) + 1;
    }
    
    Object.entries(roleDistribution).forEach(([role, count]) => {
      console.log(`   👥 ${role.toUpperCase()}: ${count} users`);
    });

    // 8. Summary and Recommendations
    console.log('\n8️⃣ Test Summary and Status...');
    
    const totalUsers = allUsers.length;
    const totalComplaints = allComplaints.length;
    const totalAttachments = allAttachments.length;
    const totalInspections = inspectionCount.length;
    const totalTasks = taskAssignmentCount.length;
    
    console.log(`📊 SYSTEM STATUS:`);
    console.log(`   👥 Users: ${totalUsers} (Admin: ${roleDistribution.admin || 0}, Staff: ${roleDistribution.staff || 0}, Passengers: ${roleDistribution.passenger || 0})`);
    console.log(`   📋 Complaints: ${totalComplaints} (${statusCounts.resolved || 0} resolved, ${statusCounts.new || 0} new)`);
    console.log(`   📎 Attachments: ${totalAttachments} files`);
    console.log(`   🔍 Inspections: ${totalInspections} reports`);
    console.log(`   📝 Task Assignments: ${totalTasks} tasks`);
    
    // System health check
    console.log('\n🏥 System Health Check:');
    
    const healthChecks = {
      'Users Setup': totalUsers >= 4,
      'Complaints Present': totalComplaints > 0,
      'Admin User Exists': roleDistribution.admin > 0,
      'Staff Users Exist': roleDistribution.staff > 0,
      'Inspector Exists': allUsers.some(u => u.email === 'inspector@railmadad.com'),
      'No Orphaned Data': orphanedAttachments === 0,
    };
    
    Object.entries(healthChecks).forEach(([check, passed]) => {
      console.log(`   ${passed ? '✅' : '❌'} ${check}`);
    });
    
    const allHealthy = Object.values(healthChecks).every(check => check);
    
    console.log(`\n🎯 Overall System Status: ${allHealthy ? '✅ HEALTHY' : '⚠️  NEEDS ATTENTION'}`);
    
    if (allHealthy) {
      console.log('\n🎉 All enhanced features are properly configured and ready for testing!');
      console.log('\n🔑 Test Credentials (password for all: password123):');
      console.log('   👑 Admin: admin@railmadad.com');
      console.log('   👤 Passenger: passenger@railmadad.com');
      console.log('   🔍 Inspector: inspector@railmadad.com');
      console.log('   👷 Staff: staff1@railmadad.com, staff2@railmadad.com, etc.');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error);
    throw error;
  }
}

if (require.main === module) {
  testEnhancedFeatures()
    .then(() => {
      console.log('\n🎉 Enhanced features testing completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Enhanced features testing failed:', error);
      process.exit(1);
    });
}

export { testEnhancedFeatures };