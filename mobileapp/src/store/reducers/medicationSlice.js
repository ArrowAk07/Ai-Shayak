import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import api from '../../api/api';

// Async thunks
export const fetchMedications = createAsyncThunk(
  'medication/fetchAll',
  async (elderId, {rejectWithValue}) => {
    try {
      const response = await api.get(`/medications/${elderId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch medications');
    }
  },
);

export const addMedication = createAsyncThunk(
  'medication/add',
  async (medicationData, {rejectWithValue}) => {
    try {
      const response = await api.post('/medications', medicationData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to add medication');
    }
  },
);

export const updateMedication = createAsyncThunk(
  'medication/update',
  async ({id, data}, {rejectWithValue}) => {
    try {
      const response = await api.put(`/medications/${id}`, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update medication');
    }
  },
);

export const deleteMedication = createAsyncThunk(
  'medication/delete',
  async (id, {rejectWithValue}) => {
    try {
      await api.delete(`/medications/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete medication');
    }
  },
);

const medicationSlice = createSlice({
  name: 'medication',
  initialState: {
    medications: [],
    isLoading: false,
    error: null,
  },
  reducers: {
    clearError: state => {
      state.error = null;
    },
    upsertMedication: (state, action) => {
      const updated = action.payload;
      if (!updated?._id) {
        return;
      }
      const index = state.medications.findIndex(m => m._id === updated._id);
      if (index !== -1) {
        state.medications[index] = {
          ...state.medications[index],
          ...updated,
        };
      } else {
        state.medications.push(updated);
      }
    },
  },
  extraReducers: builder => {
    builder
      // Fetch medications
      .addCase(fetchMedications.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMedications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.medications = action.payload;
      })
      .addCase(fetchMedications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Add medication
      .addCase(addMedication.pending, state => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(addMedication.fulfilled, (state, action) => {
        state.isLoading = false;
        state.medications.push(action.payload);
      })
      .addCase(addMedication.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Update medication
      .addCase(updateMedication.fulfilled, (state, action) => {
        const index = state.medications.findIndex(m => m._id === action.payload._id);
        if (index !== -1) {
          state.medications[index] = action.payload;
        }
      })
      // Delete medication
      .addCase(deleteMedication.fulfilled, (state, action) => {
        state.medications = state.medications.filter(m => m._id !== action.payload);
      });
  },
});

export const {clearError, upsertMedication} = medicationSlice.actions;
export default medicationSlice.reducer;
