const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import models
const User = require('./models/User');
const Interview = require('./models/Interview');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

const migrateData = async () => {
  try {
    console.log('🔄 Starting data migration...');

    // Update user roles
    const interviewersUpdated = await User.updateMany(
      { role: 'interviewer' },
      { $set: { role: 'recruiter' } }
    );
    console.log(`✅ Updated ${interviewersUpdated.modifiedCount} interviewer(s) to recruiter(s)`);

    const intervieweesUpdated = await User.updateMany(
      { role: 'interviewee' },
      { $set: { role: 'candidate' } }
    );
    console.log(`✅ Updated ${intervieweesUpdated.modifiedCount} interviewee(s) to candidate(s)`);

    // Update interview collection field name from 'interviewee' to 'candidate'
    const interviews = await Interview.find({});
    console.log(`📋 Found ${interviews.length} interviews to migrate`);

    for (const interview of interviews) {
      if (interview.interviewee && !interview.candidate) {
        await Interview.updateOne(
          { _id: interview._id },
          { 
            $set: { candidate: interview.interviewee },
            $unset: { interviewee: 1 }
          }
        );
      }
    }

    const migratedInterviews = await Interview.countDocuments({ candidate: { $exists: true } });
    console.log(`✅ Migrated ${migratedInterviews} interview records`);

    // Clean up any remaining 'interviewee' fields
    await Interview.updateMany(
      { interviewee: { $exists: true } },
      { $unset: { interviewee: 1 } }
    );

    console.log('\n🎉 Migration completed successfully!');
    console.log('\nChanges made:');
    console.log('- interviewer → recruiter');
    console.log('- interviewee → candidate');
    console.log('- Interview.interviewee field → Interview.candidate field');

  } catch (error) {
    console.error('❌ Error during migration:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
};

const runMigration = async () => {
  await connectDB();
  await migrateData();
};

runMigration();