const express = require('express');
const Interview = require('../models/Interview');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { getUpload, getSignedUrl, deleteFile, getS3 } = require('../config/s3');
const { parseResumeWithAI, extractTextFromFile, generateInterviewQuestions } = require('../services/groqService');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Extract candidate info from resume text
const extractCandidateInfo = (text) => {
  const info = {
    name: '',
    email: '',
    phone: ''
  };

  // Extract email
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  const emailMatch = text.match(emailRegex);
  if (emailMatch) {
    info.email = emailMatch[0];
  }

  // Extract phone number (various formats)
  const phoneRegex = /(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g;
  const phoneMatch = text.match(phoneRegex);
  if (phoneMatch) {
    info.phone = phoneMatch[0];
  }

  // Extract name (assuming it's at the beginning of the resume)
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  if (lines.length > 0) {
    // Take the first line that looks like a name (contains letters and spaces only)
    for (let line of lines.slice(0, 5)) { // Check first 5 lines
      const cleanLine = line.trim();
      if (/^[A-Za-z\s]+$/.test(cleanLine) && cleanLine.length > 2 && cleanLine.length < 50) {
        info.name = cleanLine;
        break;
      }
    }
  }

  return info;
};

// @route   POST /api/candidates/upload-resume
// @desc    Upload resume to S3 and parse with AI
// @access  Private (Candidate only)
router.post('/upload-resume', auth, (req, res, next) => {
  const uploadMiddleware = getUpload().single('resume');
  uploadMiddleware(req, res, next);
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Parse resume with AI (using Groq)
    let extractedInfo = null;
    try {
      // Download file from S3 temporarily for AI processing
      const AWS = require('aws-sdk');
      // Create temp directory if it doesn't exist
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Download file from S3
      const tempFilePath = path.join(tempDir, `temp-${Date.now()}-${req.file.originalname}`);
      const s3Instance = getS3();
      const s3Object = await s3Instance.getObject({
        Bucket: process.env.S3_BUCKET_NAME,
        Key: req.file.key
      }).promise();
      
      fs.writeFileSync(tempFilePath, s3Object.Body);
      
      // Extract text from file
      console.log('Extracting text from file:', tempFilePath, 'MIME type:', req.file.mimetype);
      const extractedText = await extractTextFromFile(tempFilePath, req.file.mimetype);
      console.log('Extracted text length:', extractedText?.length || 0);
      console.log('First 200 chars:', extractedText?.substring(0, 200));
      
      // Parse with AI
      console.log('Parsing with AI...');
      const aiParsedData = await parseResumeWithAI(extractedText);
      console.log('AI parsed data:', JSON.stringify(aiParsedData, null, 2));
      
      extractedInfo = {
        name: aiParsedData.personalInfo?.name || 'Not found',
        email: aiParsedData.personalInfo?.email || 'Not found',
        phone: aiParsedData.personalInfo?.phone || 'Not found',
        skills: aiParsedData.skills || [],
        experience: aiParsedData.experience || [],
        education: aiParsedData.education || [],
        projects: aiParsedData.projects || []
      };
      
      // Clean up temp file
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      
    } catch (aiError) {
      console.error('AI parsing error:', aiError.message || aiError);
      
      // Try basic text extraction as fallback
      try {
        const tempDir = path.join(__dirname, '../temp');
        const tempFilePath = path.join(tempDir, `temp-${Date.now()}-${req.file.originalname}`);
        
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }
        
        // Download file from S3 for basic extraction
        const s3Instance = getS3();
        const s3Object = await s3Instance.getObject({
          Bucket: process.env.S3_BUCKET_NAME,
          Key: req.file.key
        }).promise();
        
        fs.writeFileSync(tempFilePath, s3Object.Body);
        
        // Try basic text extraction
        const extractedText = await extractTextFromFile(tempFilePath, req.file.mimetype);
        const basicInfo = extractCandidateInfo(extractedText);
        
        extractedInfo = {
          name: basicInfo.name || 'Please update manually',
          email: basicInfo.email || 'Please update manually', 
          phone: basicInfo.phone || 'Please update manually',
          skills: [],
          experience: []
        };
        
        // Clean up temp file
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
        
      } catch (fallbackError) {
        console.error('Fallback extraction also failed:', fallbackError);
        extractedInfo = {
          name: 'Please update manually',
          email: 'Please update manually',
          phone: 'Please update manually',
          skills: [],
          experience: []
        };
      }
    }

    // Update user profile with resume info
    await User.findByIdAndUpdate(req.user.userId, {
      resume: {
        url: req.file.location,
        key: req.file.key,
        filename: req.file.originalname,
        uploadedAt: new Date()
      },
      ...(extractedInfo.name !== 'Extracted from resume' && extractedInfo.name !== 'AI parsing failed' && {
        name: extractedInfo.name
      }),
      ...(extractedInfo.phone !== 'Not available' && {
        phone: extractedInfo.phone
      })
    });

    res.json({
      success: true,
      message: 'Resume uploaded to S3 and processed successfully',
      data: {
        resumeUrl: req.file.location,
        extractedInfo,
        filename: req.file.originalname,
        s3Key: req.file.key
      }
    });

  } catch (error) {
    console.error('Resume upload error:', error);
    
    // Clean up uploaded file from S3 if there was an error
    if (req.file && req.file.key) {
      await deleteFile(req.file.key);
    }

    res.status(500).json({
      success: false,
      message: 'Error processing resume upload to S3'
    });
  }
});

// @route   POST /api/candidates/start-interview
// @desc    Start a new interview session
// @access  Private (Candidate only)
router.post('/start-interview', auth, async (req, res) => {
  try {
    const { name, email, phone, resumeUrl } = req.body;

    // Validate required fields
    if (!name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and phone are required to start the interview'
      });
    }

    // Check if there's already an ongoing interview for this user
    const existingInterview = await Interview.findOne({
      candidate: req.user.userId,
      status: { $in: ['pending', 'in-progress', 'paused'] }
    });

    if (existingInterview) {
      return res.json({
        success: true,
        message: 'Interview session found',
        interview: existingInterview
      });
    }

    // Generate initial questions
    const questions = [
      // Easy questions (20 seconds each)
      {
        question: "What is the difference between let, const, and var in JavaScript?",
        difficulty: "easy",
        timeLimit: 20
      },
      {
        question: "Explain what React components are and their purpose.",
        difficulty: "easy",
        timeLimit: 20
      },
      // Medium questions (60 seconds each)
      {
        question: "How does Node.js handle asynchronous operations? Explain the event loop.",
        difficulty: "medium",
        timeLimit: 60
      },
      {
        question: "What are React Hooks? Explain useState and useEffect with examples.",
        difficulty: "medium",
        timeLimit: 60
      },
      // Hard questions (120 seconds each)
      {
        question: "Design a scalable chat application architecture using Node.js and React. Consider real-time messaging, user authentication, and database design.",
        difficulty: "hard",
        timeLimit: 120
      },
      {
        question: "Explain how you would optimize a React application for performance. Discuss code splitting, memoization, and other techniques.",
        difficulty: "hard",
        timeLimit: 120
      }
    ];

    // Create new interview
    const interview = new Interview({
      candidate: req.user.userId,
      name,
      email,
      phone,
      resumeUrl,
      questions,
      status: 'pending'
    });

    await interview.save();

    res.status(201).json({
      success: true,
      message: 'Interview session created successfully',
      interview
    });

  } catch (error) {
    console.error('Start interview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error starting interview session'
    });
  }
});

// @route   GET /api/candidates/interview/:id
// @desc    Get interview details
// @access  Private
router.get('/interview/:id', auth, async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id).populate('candidate', 'name email');

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found'
      });
    }

    // Check if user has access to this interview
    if (req.user.role === 'candidate' && interview.candidate._id.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      interview
    });

  } catch (error) {
    console.error('Get interview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching interview'
    });
  }
});

// @route   PUT /api/candidates/interview/:id/answer
// @desc    Submit answer for current question
// @access  Private (Candidate only)
router.put('/interview/:id/answer', auth, async (req, res) => {
  try {
    const { answer, timeSpent } = req.body;
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found'
      });
    }

    // Check if user owns this interview
    if (interview.candidate.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Update current question with answer
    const currentQuestionIndex = interview.currentQuestion;
    if (currentQuestionIndex >= interview.questions.length) {
      return res.status(400).json({
        success: false,
        message: 'Interview already completed'
      });
    }

    interview.questions[currentQuestionIndex].answer = answer;
    interview.questions[currentQuestionIndex].timeSpent = timeSpent;
    interview.questions[currentQuestionIndex].answered = true;

    // Simulate AI scoring (in a real app, this would be an AI service)
    const mockAIScore = Math.floor(Math.random() * 6) + 5; // Score between 5-10
    interview.questions[currentQuestionIndex].aiScore = mockAIScore;
    interview.questions[currentQuestionIndex].aiComment = `Good answer! Shows understanding of the concept.`;

    // Move to next question or complete interview
    interview.currentQuestion += 1;
    
    if (interview.currentQuestion >= interview.questions.length) {
      // Interview completed
      interview.status = 'completed';
      interview.endTime = new Date();
      interview.calculateTotalScore();
      interview.finalSummary = `Candidate showed good understanding of full-stack development concepts. Strong performance in ${interview.questions.filter(q => q.aiScore >= 8).length} out of ${interview.questions.length} questions.`;
    } else {
      interview.status = 'in-progress';
      if (!interview.startTime) {
        interview.startTime = new Date();
      }
    }

    await interview.save();

    res.json({
      success: true,
      message: 'Answer submitted successfully',
      interview
    });

  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting answer'
    });
  }
});

// @route   PUT /api/candidates/interview/:id/pause
// @desc    Pause interview
// @access  Private (Candidate only)
router.put('/interview/:id/pause', auth, async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);

    if (!interview || interview.candidate.toString() !== req.user.userId) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found'
      });
    }

    interview.status = 'paused';
    interview.pausedAt = new Date();
    await interview.save();

    res.json({
      success: true,
      message: 'Interview paused successfully',
      interview
    });

  } catch (error) {
    console.error('Pause interview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error pausing interview'
    });
  }
});

// @route   PUT /api/candidates/interview/:id/resume
// @desc    Resume interview
// @access  Private (Candidate only)
router.put('/interview/:id/resume', auth, async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);

    if (!interview || interview.candidate.toString() !== req.user.userId) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found'
      });
    }

    interview.status = 'in-progress';
    interview.resumedAt = new Date();
    await interview.save();

    res.json({
      success: true,
      message: 'Interview resumed successfully',
      interview
    });

  } catch (error) {
    console.error('Resume interview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resuming interview'
    });
  }
});

module.exports = router;