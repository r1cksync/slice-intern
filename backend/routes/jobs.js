const express = require('express');
const router = express.Router();
const Job = require('../models/Job');
const User = require('../models/User');
const Interview = require('../models/Interview');
const auth = require('../middleware/auth');
const { getUpload } = require('../config/s3');
const { parseResumeWithAI, extractTextFromFile, generateInterviewQuestions } = require('../services/groqService');

// @route   GET /api/jobs
// @desc    Get all active jobs (for candidates)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, search, location, jobType, experienceLevel } = req.query;
    
    let query = { status: 'active' };
    
    // Add search filters
    if (search) {
      query.$text = { $search: search };
    }
    
    if (location) {
      query.location = new RegExp(location, 'i');
    }
    
    if (jobType) {
      query.jobType = jobType;
    }
    
    if (experienceLevel) {
      query.experienceLevel = experienceLevel;
    }
    
    const jobs = await Job.find(query)
      .populate('recruiter', 'name company')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-applicants'); // Don't send applicant data to public
    
    const total = await Job.countDocuments(query);
    
    res.json({
      jobs,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/jobs/:id
// @desc    Get single job details
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('recruiter', 'name company')
      .select('-applicants');
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    res.json(job);
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/jobs
// @desc    Create a new job posting (recruiters only)
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({ message: 'Access denied. Recruiters only.' });
    }
    
    const {
      title,
      company,
      description,
      requirements,
      skills,
      location,
      jobType,
      experienceLevel,
      salaryRange,
      applicationDeadline
    } = req.body;
    
    const job = new Job({
      title,
      company,
      description,
      requirements: Array.isArray(requirements) ? requirements : [],
      skills: Array.isArray(skills) ? skills : [],
      location,
      jobType,
      experienceLevel,
      salaryRange,
      recruiter: req.user.userId,
      applicationDeadline
    });
    
    await job.save();
    await job.populate('recruiter', 'name company');
    
    res.status(201).json(job);
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/jobs/:id
// @desc    Update job posting (job owner only)
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check if user is the job owner
    if (job.recruiter.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied. Not job owner.' });
    }
    
    const allowedUpdates = [
      'title', 'company', 'description', 'requirements', 'skills',
      'location', 'jobType', 'experienceLevel', 'salaryRange',
      'status', 'applicationDeadline'
    ];
    
    const updates = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    
    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('recruiter', 'name company');
    
    res.json(updatedJob);
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({ message: error.message });
  }
});

// @route   DELETE /api/jobs/:id
// @desc    Delete job posting (job owner only)
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check if user is the job owner
    if (job.recruiter.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied. Not job owner.' });
    }
    
    await Job.findByIdAndDelete(req.params.id);
    res.json({ message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/jobs/:id/apply
// @desc    Apply to a job with resume upload
// @access  Private (candidates only)
router.post('/:id/apply', auth, (req, res, next) => {
  const uploadMiddleware = getUpload().single('resume');
  uploadMiddleware(req, res, next);
}, async (req, res) => {
  try {
    if (req.user.role !== 'candidate') {
      return res.status(403).json({ message: 'Access denied. Candidates only.' });
    }
    
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    if (job.status !== 'active') {
      return res.status(400).json({ message: 'Job is no longer accepting applications' });
    }
    
    // Check if already applied
    const existingApplication = job.applicants.find(
      app => app.candidate.toString() === req.user.userId
    );
    
    if (existingApplication) {
      return res.status(400).json({ message: 'You have already applied to this job' });
    }
    
    let resumeData = null;
    let aiParsedData = null;
    
    // Process uploaded resume
    if (req.file) {
      try {
        resumeData = {
          url: req.file.location,
          key: req.file.key,
          filename: req.file.originalname,
          uploadedAt: new Date()
        };
      } catch (error) {
        console.error('Error processing resume:', error);
      }
    }
    
    // Add application to job
    const application = {
      candidate: req.user.userId,
      appliedAt: new Date(),
      status: 'applied',
      resume: resumeData,
      coverLetter: req.body.coverLetter || ''
    };
    
    job.applicants.push(application);
    await job.save();
    
    // Create interview record with AI-generated questions
    let interviewQuestions = [
      "Tell me about yourself and your background.",
      "Why are you interested in this position?",
      "What are your greatest strengths?",
      "Describe a challenging project you've worked on.",
      "Where do you see yourself in 5 years?"
    ];
    
    try {
      if (aiParsedData) {
        interviewQuestions = await generateInterviewQuestions(aiParsedData, job.description);
      }
    } catch (error) {
      console.error('Error generating AI questions:', error);
    }
    
    const interview = new Interview({
      candidate: req.user.userId,
      recruiter: job.recruiter,
      jobId: job._id,
      questions: interviewQuestions.map(q => ({
        question: q,
        answered: false
      })),
      status: 'pending',
      currentQuestion: 0
    });
    
    await interview.save();
    
    // Update application with interview ID
    const updatedJob = await Job.findOneAndUpdate(
      { 
        _id: job._id,
        'applicants.candidate': req.user.userId
      },
      { 
        $set: { 'applicants.$.interviewId': interview._id }
      },
      { new: true }
    );
    
    res.status(201).json({
      message: 'Application submitted successfully',
      applicationId: application._id,
      interviewId: interview._id
    });
    
  } catch (error) {
    console.error('Error applying to job:', error);
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/jobs/recruiter/my-jobs
// @desc    Get recruiter's job postings
// @access  Private (recruiters only)
router.get('/recruiter/my-jobs', auth, async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({ message: 'Access denied. Recruiters only.' });
    }
    
    const jobs = await Job.find({ recruiter: req.user.userId })
      .populate('applicants.candidate', 'name email')
      .sort({ createdAt: -1 });
    
    res.json(jobs);
  } catch (error) {
    console.error('Error fetching recruiter jobs:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/jobs/:jobId/applicants
// @desc    Get job applicants (job owner only)
// @access  Private
router.get('/:jobId/applicants', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId)
      .populate('applicants.candidate', 'name email phone')
      .populate('applicants.interviewId');
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check if user is the job owner
    if (job.recruiter.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied. Not job owner.' });
    }
    
    res.json(job.applicants);
  } catch (error) {
    console.error('Error fetching job applicants:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;