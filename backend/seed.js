const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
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

const seedData = async () => {
  try {
    console.log('Seeding test data...');

    // Clear existing data
    await User.deleteMany({});
    await Interview.deleteMany({});
    console.log('Cleared existing data');

    // Create test users
    const hashedPassword = await bcrypt.hash('password123', 10);

    const recruiter = new User({
      name: 'John Recruiter',
      email: 'recruiter@test.com',
      password: hashedPassword,
      role: 'recruiter',
      phone: '+1234567890',
      company: 'Tech Corp',
      designation: 'Senior Developer'
    });

    const candidate = new User({
      name: 'Jane Candidate',
      email: 'candidate@test.com',
      password: hashedPassword,
      role: 'candidate',
      phone: '+0987654321'
    });

    await recruiter.save();
    await candidate.save();
    console.log('Created test users');

    // Create sample interview - all questions unanswered for fresh experience
    const sampleQuestions = [
      {
        question: "What is the difference between let, const, and var in JavaScript?",
        difficulty: "easy",
        timeLimit: 20,
        answer: "",
        aiScore: 0,
        aiComment: "",
        timeSpent: 0,
        answered: false
      },
      {
        question: "Explain what React components are and their purpose.",
        difficulty: "easy",
        timeLimit: 20,
        answer: "",
        aiScore: 0,
        aiComment: "",
        timeSpent: 0,
        answered: false
      },
      {
        question: "How does Node.js handle asynchronous operations? Explain the event loop.",
        difficulty: "medium",
        timeLimit: 60,
        answer: "",
        aiScore: 0,
        aiComment: "",
        timeSpent: 0,
        answered: false
      },
      {
        question: "What are React Hooks? Explain useState and useEffect with examples.",
        difficulty: "medium",
        timeLimit: 60,
        answer: "",
        aiScore: 0,
        aiComment: "",
        timeSpent: 0,
        answered: false
      },
      {
        question: "Design a scalable chat application architecture using Node.js and React.",
        difficulty: "hard",
        timeLimit: 120,
        answer: "",
        aiScore: 0,
        aiComment: "",
        timeSpent: 0,
        answered: false
      },
      {
        question: "Explain performance optimization techniques for React applications.",
        difficulty: "hard",
        timeLimit: 120,
        answer: "",
        aiScore: 0,
        aiComment: "",
        timeSpent: 0,
        answered: false
      }
    ];

    const interview = new Interview({
      candidate: candidate._id,
      name: 'Jane Candidate',
      email: 'candidate@test.com',
      phone: '+0987654321',
      status: 'pending',
      currentQuestion: 0,
      questions: sampleQuestions,
      totalScore: 0,
      finalSummary: '',
      startTime: null
    });

    await interview.save();
    console.log('Created sample interview');

    // Create completed interview
    const completedQuestions = sampleQuestions.map(q => ({
      ...q,
      answered: true,
      answer: q.answer || "Sample answer for completed interview",
      aiScore: Math.floor(Math.random() * 4) + 6, // Random score 6-10
      aiComment: "AI feedback for this answer.",
      timeSpent: Math.floor(Math.random() * q.timeLimit * 0.8)
    }));

    const completedInterview = new Interview({
      candidate: candidate._id,
      name: 'Alice Developer',
      email: 'alice@test.com',
      phone: '+1122334455',
      status: 'completed',
      currentQuestion: 6,
      questions: completedQuestions,
      totalScore: 75,
      finalSummary: 'Strong candidate with good technical knowledge. Shows promise in full-stack development.',
      startTime: new Date(Date.now() - 7200000), // 2 hours ago
      endTime: new Date(Date.now() - 3600000) // 1 hour ago
    });

    await completedInterview.save();
    console.log('Created completed interview');

    console.log('\n✅ Test data seeded successfully!');
    console.log('\nTest Accounts:');
    console.log('Recruiter: recruiter@test.com / password123');
    console.log('Candidate: candidate@test.com / password123');
    console.log('\nSample interviews created for testing the dashboard.');

  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
};

const runSeeder = async () => {
  await connectDB();
  await seedData();
};

runSeeder();