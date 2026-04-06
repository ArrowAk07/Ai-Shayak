import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../api/api';

const safeMsg = (msg, fallback) => {
  if (!msg) return fallback;
  return typeof msg === "string" ? msg : JSON.stringify(msg);
};

export const login = createAsyncThunk(
  'auth/login',
  async ({email, password}, {rejectWithValue}) => {
    try {
      const response = await api.post('/auth/login', {email, password});
      const {token, user, elderAccessCode} = response.data;
      const userWithCode = {...user, elderAccessCode};
      await AsyncStorage.setItem('authToken', token);
      return {token, user: userWithCode};
    } catch (error) {
      const msg = safeMsg(error.response?.data?.message, 'Login failed');
      return rejectWithValue(msg);
    }
  }
);

export const signup = createAsyncThunk(
  'auth/signup',
  async (userData, {rejectWithValue}) => {
    try {
      const response = await api.post('/auth/signup', userData);
      const {token, user, elderAccessCode} = response.data;
      const userWithCode = {...user, elderAccessCode};
      await AsyncStorage.setItem('authToken', token);
      return {token, user: userWithCode, elderAccessCode};
    } catch (error) {
      const msg = safeMsg(error.response?.data?.message, 'Signup failed');
      return rejectWithValue(msg);
    }
  }
);

export const elderLogin = createAsyncThunk(
  'auth/elderLogin',
  async (accessCode, {rejectWithValue}) => {
    try {
      const response = await api.post('/auth/elder-login', {accessCode});
      const {token, user} = response.data;

      await AsyncStorage.setItem('authToken', token);
      return {token, user};
    } catch (error) {
      const msg = safeMsg(error.response?.data?.message, 'Invalid Access Code');
      return rejectWithValue(msg);
    }
  }
);

export const logout = createAsyncThunk('auth/logout', async () => {
  await AsyncStorage.removeItem('authToken');
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: null,
    isLoading: false,
    error: null,
    isAuthenticated: false,
  },
  reducers: {
    clearError: state => {
      state.error = null;
    },
    setUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
    setCredentials: (state, action) => {
      const {user, token} = action.payload || {};
      state.user = user || null;
      state.token = token || null;
      state.isAuthenticated = !!user;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(login.pending, state => { state.isLoading = true; state.error = null; })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(signup.pending, state => { state.isLoading = true; state.error = null; })
      .addCase(signup.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(signup.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(elderLogin.pending, state => { state.isLoading = true; state.error = null; })
      .addCase(elderLogin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(elderLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(logout.fulfilled, state => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.error = null;
      });
  },
});

export const {clearError, setUser, setCredentials} = authSlice.actions;
export default authSlice.reducer;
