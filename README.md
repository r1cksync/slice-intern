# AI-Powered Interview Assistant

A full-stack application for conducting AI-powered technical interviews with separate interfaces for interviewers and interviewees.

## Features

### For Interviewees:
- Resume upload (PDF/DOCX) with automatic information extraction
- Real-time interview chat with AI-generated questions
- Timer-based questions (Easy: 20s, Medium: 60s, Hard: 120s)
- Pause/Resume functionality
- Progress tracking
- Automatic scoring and feedback

### For Interviewers:
- Dashboard with interview statistics
- Candidate management and filtering
- Detailed interview views with Q&A history
- Score editing and manual review
- Real-time interview monitoring

## Tech Stack

### Backend:
- Node.js with Express
- MongoDB with Mongoose
- JWT Authentication
- Socket.io for real-time updates
- File upload with Multer
- PDF/DOCX text extraction
- bcryptjs for password hashing

### Frontend:
- React 18 with TypeScript
- Redux Toolkit for state management
- Redux Persist for data persistence
- Ant Design for UI components
- Axios for API calls
- Socket.io-client for real-time updates

## Setup Instructions

### Prerequisites:
- Node.js (v16 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

### Backend Setup:

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file with the following variables:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/interview_assistant
JWT_SECRET=your_jwt_secret_key_here_make_it_strong
JWT_EXPIRE=30d
```

4. Make sure MongoDB is running locally or update the `MONGODB_URI` to point to your MongoDB Atlas cluster.

5. Start the backend server:
```bash
npm run dev
```

The server will start on http://localhost:5000

### Frontend Setup:

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

The application will open in your browser at http://localhost:3000

## User Accounts

### Creating Accounts:

1. **Interviewer Account:**
   - Select "Interviewer" role during registration
   - Provide company name and designation
   - Access dashboard to view all interviews

2. **Interviewee Account:**
   - Select "Interviewee" role during registration
   - Upload resume and complete profile
   - Start technical interview

## Interview Flow

1. **Resume Upload:** Interviewee uploads PDF/DOCX resume
2. **Information Extraction:** System extracts name, email, phone
3. **Profile Completion:** User completes any missing information
4. **Interview Start:** 6 questions total (2 Easy → 2 Medium → 2 Hard)
5. **Real-time Scoring:** AI provides scores and feedback
6. **Final Summary:** Complete interview summary generated

## API Endpoints

### Authentication:
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Candidates (Interviewee):
- `POST /api/candidates/upload-resume` - Upload resume
- `POST /api/candidates/start-interview` - Start interview
- `PUT /api/candidates/interview/:id/answer` - Submit answer
- `PUT /api/candidates/interview/:id/pause` - Pause interview
- `PUT /api/candidates/interview/:id/resume` - Resume interview

### Interviews (Interviewer):
- `GET /api/interviews` - Get all interviews
- `GET /api/interviews/:id` - Get interview details
- `GET /api/interviews/stats/overview` - Get dashboard stats
- `PUT /api/interviews/:id/score` - Update interview score
- `DELETE /api/interviews/:id` - Delete interview

## Database Schema

### User Collection:
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: String (interviewer/interviewee),
  phone: String,
  company: String (interviewer only),
  designation: String (interviewer only)
}
```

### Interview Collection:
```javascript
{
  interviewee: ObjectId (ref: User),
  name: String,
  email: String,
  phone: String,
  resumeUrl: String,
  status: String (pending/in-progress/paused/completed),
  currentQuestion: Number,
  questions: [{
    question: String,
    difficulty: String (easy/medium/hard),
    timeLimit: Number,
    answer: String,
    aiScore: Number,
    aiComment: String,
    timeSpent: Number,
    answered: Boolean
  }],
  totalScore: Number,
  finalSummary: String,
  timestamps
}
```

## File Structure

```
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   └── Interview.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── candidates.js
│   │   └── interviews.js
│   ├── middleware/
│   │   └── auth.js
│   ├── uploads/
│   ├── server.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   ├── Interviewee/
│   │   │   └── Interviewer/
│   │   ├── store/
│   │   │   ├── slices/
│   │   │   └── store.ts
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── index.tsx
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

## Features Implemented

✅ Separate login/signup for interviewer and interviewee  
✅ Resume upload with PDF/DOCX support  
✅ Automatic information extraction from resumes  
✅ 6-question interview flow with difficulty progression  
✅ Timer-based questions with auto-submission  
✅ Pause/Resume functionality with Welcome Back modal  
✅ Real-time scoring and AI feedback simulation  
✅ Interviewer dashboard with statistics  
✅ Candidate management with search and filtering  
✅ Detailed interview views  
✅ Score editing capabilities  
✅ Data persistence with Redux Persist  
✅ Responsive UI with Ant Design  
✅ Authentication with JWT  
✅ File upload handling  
✅ Error handling and loading states  

## Development Notes

- The AI scoring is currently simulated with random scores between 5-10
- Resume text extraction works for PDF and DOCX files
- Real-time updates can be implemented using the included Socket.io setup
- The application includes comprehensive error handling
- All forms include validation
- Data is persisted locally using Redux Persist
- The UI is responsive and works on mobile devices

## Future Enhancements

- Integration with actual AI services (OpenAI, etc.)
- Video interview capabilities
- Advanced analytics and reporting
- Email notifications
- Interview scheduling
- Multiple question banks
- Custom interview templates
- Export functionality for interview reports