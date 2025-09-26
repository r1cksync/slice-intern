import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import api from '../../services/api';

export interface Question {
  question: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimit: number;
  answer: string;
  aiScore: number;
  aiComment: string;
  timeSpent: number;
  answered: boolean;
}

export interface Interview {
  _id: string;
  candidate: string;
  name: string;
  email: string;
  phone: string;
  resumeUrl?: string;
  status: 'pending' | 'in-progress' | 'paused' | 'completed';
  currentQuestion: number;
  questions: Question[];
  totalScore: number;
  finalSummary: string;
  startTime?: string;
  endTime?: string;
  pausedAt?: string;
  resumedAt?: string;
  totalTimeSpent: number;
  createdAt: string;
  updatedAt: string;
}

interface InterviewState {
  currentInterview: Interview | null;
  isLoading: boolean;
  isUploading: boolean;
  error: string | null;
  resumeInfo: {
    name: string;
    email: string;
    phone: string;
    resumeUrl?: string;
  } | null;
  uploadedResume: string | null;
  timer: {
    timeLeft: number;
    isActive: boolean;
  };
  showWelcomeBack: boolean;
}

const initialState: InterviewState = {
  currentInterview: null,
  isLoading: false,
  isUploading: false,
  error: null,
  resumeInfo: null,
  uploadedResume: null,
  timer: {
    timeLeft: 0,
    isActive: false,
  },
  showWelcomeBack: false,
};

// Async thunks
export const uploadResume = createAsyncThunk(
  'interview/uploadResume',
  async (file: File, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append('resume', file);
      
      const response = await api.post('/candidates/upload-resume', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Resume upload failed');
    }
  }
);

export const startInterview = createAsyncThunk(
  'interview/start',
  async (candidateInfo: { name: string; email: string; phone: string; resumeUrl?: string }, { rejectWithValue }) => {
    try {
      const response = await api.post('/candidates/start-interview', candidateInfo);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to start interview');
    }
  }
);

export const submitAnswer = createAsyncThunk(
  'interview/submitAnswer',
  async (
    { interviewId, answer, timeSpent }: { interviewId: string; answer: string; timeSpent: number },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.put(`/candidates/interview/${interviewId}/answer`, {
        answer,
        timeSpent,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to submit answer');
    }
  }
);

export const pauseInterview = createAsyncThunk(
  'interview/pause',
  async (interviewId: string, { rejectWithValue }) => {
    try {
      const response = await api.put(`/candidates/interview/${interviewId}/pause`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to pause interview');
    }
  }
);

export const resumeInterview = createAsyncThunk(
  'interview/resume',
  async (interviewId: string, { rejectWithValue }) => {
    try {
      const response = await api.put(`/candidates/interview/${interviewId}/resume`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to resume interview');
    }
  }
);

export const getInterview = createAsyncThunk(
  'interview/get',
  async (interviewId: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/candidates/interview/${interviewId}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get interview');
    }
  }
);

const interviewSlice = createSlice({
  name: 'interview',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setResumeInfo: (state, action: PayloadAction<{ name: string; email: string; phone: string; resumeUrl?: string }>) => {
      state.resumeInfo = action.payload;
    },
    updateResumeField: (state, action: PayloadAction<{ field: string; value: string }>) => {
      if (state.resumeInfo) {
        (state.resumeInfo as any)[action.payload.field] = action.payload.value;
      }
    },
    startTimer: (state, action: PayloadAction<number>) => {
      state.timer.timeLeft = action.payload;
      state.timer.isActive = true;
    },
    stopTimer: (state) => {
      state.timer.isActive = false;
    },
    tickTimer: (state) => {
      if (state.timer.isActive && state.timer.timeLeft > 0) {
        state.timer.timeLeft -= 1;
      }
      if (state.timer.timeLeft <= 0) {
        state.timer.isActive = false;
      }
    },
    resetTimer: (state) => {
      state.timer.timeLeft = 0;
      state.timer.isActive = false;
    },
    setWelcomeBack: (state, action: PayloadAction<boolean>) => {
      state.showWelcomeBack = action.payload;
    },
    resetInterview: (state) => {
      state.currentInterview = null;
      state.resumeInfo = null;
      state.uploadedResume = null;
      state.timer = { timeLeft: 0, isActive: false };
      state.showWelcomeBack = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Upload Resume
      .addCase(uploadResume.pending, (state) => {
        state.isUploading = true;
        state.error = null;
      })
      .addCase(uploadResume.fulfilled, (state, action) => {
        state.isUploading = false;
        state.uploadedResume = action.payload.data.resumeUrl;
        state.resumeInfo = {
          name: action.payload.data.extractedInfo.name,
          email: action.payload.data.extractedInfo.email,
          phone: action.payload.data.extractedInfo.phone,
          resumeUrl: action.payload.data.resumeUrl
        };
        state.error = null;
      })
      .addCase(uploadResume.rejected, (state, action) => {
        state.isUploading = false;
        state.error = action.payload as string;
      })
      // Start Interview
      .addCase(startInterview.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(startInterview.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentInterview = action.payload.interview;
        state.error = null;
        
        // Check if this is a resumed interview
        if (action.payload.interview.status === 'paused') {
          state.showWelcomeBack = true;
        }
      })
      .addCase(startInterview.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Submit Answer
      .addCase(submitAnswer.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(submitAnswer.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentInterview = action.payload.interview;
        state.timer.isActive = false;
        state.timer.timeLeft = 0;
        state.error = null;
      })
      .addCase(submitAnswer.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Pause Interview
      .addCase(pauseInterview.fulfilled, (state, action) => {
        state.currentInterview = action.payload.interview;
        state.timer.isActive = false;
      })
      // Resume Interview
      .addCase(resumeInterview.fulfilled, (state, action) => {
        state.currentInterview = action.payload.interview;
        state.showWelcomeBack = false;
      })
      // Get Interview
      .addCase(getInterview.fulfilled, (state, action) => {
        state.currentInterview = action.payload.interview;
        
        // Check if this is a paused interview
        if (action.payload.interview.status === 'paused') {
          state.showWelcomeBack = true;
        }
      });
  },
});

export const {
  clearError,
  setResumeInfo,
  updateResumeField,
  startTimer,
  stopTimer,
  tickTimer,
  resetTimer,
  setWelcomeBack,
  resetInterview,
} = interviewSlice.actions;

export default interviewSlice.reducer;