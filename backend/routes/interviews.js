const express = require('express');
const Interview = require('../models/Interview');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/interviews
// @desc    Get all interviews (for recruiter dashboard)
// @access  Private (Recruiter only)
router.get('/', auth, async (req, res) => {
  try {
    // Only recruiters can see all interviews
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Recruiter access required.'
      });
    }

    const { page = 1, limit = 10, status, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    // Build query
    let query = {};
    
    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const interviews = await Interview.find(query)
      .populate('candidate', 'name email')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await Interview.countDocuments(query);

    res.json({
      success: true,
      interviews,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalInterviews: total,
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Get interviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching interviews'
    });
  }
});

// @route   GET /api/interviews/:id
// @desc    Get specific interview details
// @access  Private (Recruiter only)
router.get('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Recruiter access required.'
      });
    }

    const interview = await Interview.findById(req.params.id)
      .populate('candidate', 'name email phone company designation');

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found'
      });
    }

    res.json({
      success: true,
      interview
    });

  } catch (error) {
    console.error('Get interview details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching interview details'
    });
  }
});

// @route   GET /api/interviews/stats/overview
// @desc    Get interview statistics for dashboard
// @access  Private (Recruiter only)
router.get('/stats/overview', auth, async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Recruiter access required.'
      });
    }

    const stats = await Interview.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          avgScore: { $avg: '$totalScore' }
        }
      }
    ]);

    const totalInterviews = await Interview.countDocuments();
    const completedInterviews = await Interview.countDocuments({ status: 'completed' });
    const averageScore = await Interview.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, avgScore: { $avg: '$totalScore' } } }
    ]);

    // Get recent interviews
    const recentInterviews = await Interview.find()
      .populate('candidate', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        total: totalInterviews,
        completed: completedInterviews,
        averageScore: averageScore.length > 0 ? Math.round(averageScore[0].avgScore) : 0,
        statusBreakdown: stats,
        recentInterviews
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics'
    });
  }
});

// @route   PUT /api/interviews/:id/score
// @desc    Update interview score (manual override by recruiter)
// @access  Private (Recruiter only)
router.put('/:id/score', auth, async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Recruiter access required.'
      });
    }

    const { totalScore, finalSummary } = req.body;
    
    const interview = await Interview.findById(req.params.id);
    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found'
      });
    }

    if (totalScore !== undefined) {
      interview.totalScore = Math.max(0, Math.min(100, totalScore)); // Ensure score is between 0-100
    }

    if (finalSummary) {
      interview.finalSummary = finalSummary;
    }

    await interview.save();

    res.json({
      success: true,
      message: 'Interview score updated successfully',
      interview
    });

  } catch (error) {
    console.error('Update score error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating interview score'
    });
  }
});

// @route   DELETE /api/interviews/:id
// @desc    Delete interview
// @access  Private (Recruiter only)
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Recruiter access required.'
      });
    }

    const interview = await Interview.findById(req.params.id);
    if (!interview) {
      return res.status(404).json({
        success: false,
        message: 'Interview not found'
      });
    }

    await Interview.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Interview deleted successfully'
    });

  } catch (error) {
    console.error('Delete interview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting interview'
    });
  }
});

module.exports = router;