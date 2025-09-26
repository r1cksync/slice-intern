const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true
  },
  timeLimit: {
    type: Number,
    required: true // in seconds
  },
  answer: {
    type: String,
    default: ''
  },
  aiScore: {
    type: Number,
    min: 0,
    max: 10,
    default: 0
  },
  aiComment: {
    type: String,
    default: ''
  },
  timeSpent: {
    type: Number,
    default: 0 // in seconds
  },
  answered: {
    type: Boolean,
    default: false
  }
});

const interviewSchema = new mongoose.Schema({
  candidate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  resumeUrl: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'paused', 'completed'],
    default: 'pending'
  },
  currentQuestion: {
    type: Number,
    default: 0
  },
  questions: [questionSchema],
  totalScore: {
    type: Number,
    default: 0
  },
  finalSummary: {
    type: String,
    default: ''
  },
  startTime: {
    type: Date
  },
  endTime: {
    type: Date
  },
  pausedAt: {
    type: Date
  },
  resumedAt: {
    type: Date
  },
  totalTimeSpent: {
    type: Number,
    default: 0 // in seconds
  }
}, {
  timestamps: true
});

// Calculate total score
interviewSchema.methods.calculateTotalScore = function() {
  const totalPossibleScore = this.questions.length * 10; // Max 10 points per question
  const actualScore = this.questions.reduce((sum, q) => sum + q.aiScore, 0);
  this.totalScore = Math.round((actualScore / totalPossibleScore) * 100);
  return this.totalScore;
};

module.exports = mongoose.model('Interview', interviewSchema);