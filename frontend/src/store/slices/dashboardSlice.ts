import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';
import { Interview } from './interviewSlice';

interface DashboardStats {
  total: number;
  completed: number;
  averageScore: number;
  statusBreakdown: Array<{
    _id: string;
    count: number;
    avgScore: number;
  }>;
  recentInterviews: Interview[];
}

interface DashboardState {
  interviews: Interview[];
  stats: DashboardStats | null;
  selectedInterview: Interview | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    currentPage: number;
    totalPages: number;
    totalInterviews: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  filters: {
    status: string;
    search: string;
    sortBy: string;
    sortOrder: 'asc' | 'desc';
  };
}

const initialState: DashboardState = {
  interviews: [],
  stats: null,
  selectedInterview: null,
  isLoading: false,
  error: null,
  pagination: {
    currentPage: 1,
    totalPages: 1,
    totalInterviews: 0,
    hasNext: false,
    hasPrev: false,
  },
  filters: {
    status: 'all',
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  },
};

// Async thunks
export const fetchInterviews = createAsyncThunk(
  'dashboard/fetchInterviews',
  async (params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {}, { rejectWithValue }) => {
    try {
      const queryParams = new URLSearchParams();
      
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          queryParams.append(key, value.toString());
        }
      });

      const response = await api.get(`/interviews?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch interviews');
    }
  }
);

export const fetchInterviewDetails = createAsyncThunk(
  'dashboard/fetchInterviewDetails',
  async (interviewId: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/interviews/${interviewId}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch interview details');
    }
  }
);

export const fetchDashboardStats = createAsyncThunk(
  'dashboard/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/interviews/stats/overview');
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch statistics');
    }
  }
);

export const updateInterviewScore = createAsyncThunk(
  'dashboard/updateScore',
  async (
    { interviewId, totalScore, finalSummary }: {
      interviewId: string;
      totalScore?: number;
      finalSummary?: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.put(`/interviews/${interviewId}/score`, {
        totalScore,
        finalSummary,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update score');
    }
  }
);

export const deleteInterview = createAsyncThunk(
  'dashboard/deleteInterview',
  async (interviewId: string, { rejectWithValue }) => {
    try {
      await api.delete(`/interviews/${interviewId}`);
      return interviewId;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete interview');
    }
  }
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearSelectedInterview: (state) => {
      state.selectedInterview = null;
    },
    resetDashboard: (state) => {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Interviews
      .addCase(fetchInterviews.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchInterviews.fulfilled, (state, action) => {
        state.isLoading = false;
        state.interviews = action.payload.interviews;
        state.pagination = action.payload.pagination;
        state.error = null;
      })
      .addCase(fetchInterviews.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch Interview Details
      .addCase(fetchInterviewDetails.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchInterviewDetails.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedInterview = action.payload.interview;
        state.error = null;
      })
      .addCase(fetchInterviewDetails.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch Stats
      .addCase(fetchDashboardStats.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.isLoading = false;
        state.stats = action.payload.stats;
        state.error = null;
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Update Score
      .addCase(updateInterviewScore.fulfilled, (state, action) => {
        const updatedInterview = action.payload.interview;
        const index = state.interviews.findIndex(i => i._id === updatedInterview._id);
        if (index !== -1) {
          state.interviews[index] = updatedInterview;
        }
        if (state.selectedInterview?._id === updatedInterview._id) {
          state.selectedInterview = updatedInterview;
        }
      })
      // Delete Interview
      .addCase(deleteInterview.fulfilled, (state, action) => {
        const interviewId = action.payload;
        state.interviews = state.interviews.filter(i => i._id !== interviewId);
        if (state.selectedInterview?._id === interviewId) {
          state.selectedInterview = null;
        }
      });
  },
});

export const { clearError, setFilters, clearSelectedInterview, resetDashboard } = dashboardSlice.actions;
export default dashboardSlice.reducer;