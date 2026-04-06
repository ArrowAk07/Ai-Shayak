import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import api from '../../api/api';

// Async thunks
export const fetchAdherenceLog = createAsyncThunk(
  'adherence/fetchLog',
  async (elderId, {rejectWithValue}) => {
    try {
      const response = await api.get(`/adherence/${elderId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch adherence log');
    }
  },
);

export const logAdherence = createAsyncThunk(
  'adherence/log',
  async (adherenceData, {rejectWithValue}) => {
    try {
      const response = await api.post('/adherence', adherenceData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to log adherence');
    }
  },
);

const adherenceSlice = createSlice({
  name: 'adherence',
  initialState: {
    logs: [],
    isLoading: false,
    error: null,
  },
  reducers: {
    clearError: state => {
      state.error = null;
    },
  },
  extraReducers: builder => {
    builder
      // Fetch adherence log
      .addCase(fetchAdherenceLog.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAdherenceLog.fulfilled, (state, action) => {
        state.isLoading = false;
        state.logs = action.payload;
      })
      .addCase(fetchAdherenceLog.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Log adherence
      .addCase(logAdherence.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(logAdherence.fulfilled, (state, action) => {
        state.isLoading = false;
        state.logs.unshift(action.payload);
      })
      .addCase(logAdherence.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const {clearError} = adherenceSlice.actions;
export default adherenceSlice.reducer;
