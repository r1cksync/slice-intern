const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  role: {
    type: String,
    enum: ['recruiter', 'candidate'],
    required: [true, 'Role is required']
  },
  phone: {
    type: String,
    trim: true
  },
  // Recruiter specific fields
  company: {
    type: String,
    trim: true
  },
  designation: {
    type: String,
    trim: true
  },
  // Candidate specific fields
  resume: {
    url: String,
    key: String, // S3 key for file deletion
    filename: String,
    uploadedAt: Date
  },
  resumeUrl: {
    type: String // Keep for backward compatibility
  },
  skills: [{
    type: String
  }],
  experience: {
    type: Number,
    default: 0
  },
  // AI parsed resume data
  parsedResumeData: {
    personalInfo: {
      name: String,
      email: String,
      phone: String,
      location: String,
      linkedIn: String,
      github: String
    },
    summary: String,
    skills: [String],
    experience: [{
      company: String,
      position: String,
      duration: String,
      description: String,
      technologies: [String]
    }],
    education: [{
      institution: String,
      degree: String,
      field: String,
      year: String,
      gpa: String
    }],
    projects: [{
      name: String,
      description: String,
      technologies: [String],
      url: String
    }],
    certifications: [{
      name: String,
      issuer: String,
      year: String
    }],
    languages: [String]
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);