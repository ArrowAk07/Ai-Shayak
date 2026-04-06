import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';


const DEFAULT_BASE_URL = "http://10.244.223.253:3000/api";

// Base URL - update this if you deploy the Node server elsewhere
// const DEFAULT_BASE_URL = Platform.select({
//   ios: 'http://localhost:3000/api',
//   android: 'http://10.0.2.2:3000/api', // Android emulator reaches the host machine with 10.0.2.2
//   default: 'http://10.0.2.2:3000/api',
// });

// Allow overriding via global for quick manual testing (set before creating the axios instance)
/* eslint-disable no-underscore-dangle */
const BASE_URL = global.__API_BASE_URL__ || DEFAULT_BASE_URL;
/* eslint-enable no-underscore-dangle */

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async config => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

// Response interceptor for error handling
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Handle unauthorized - clear token and redirect to login
      AsyncStorage.removeItem('authToken');
    }
    return Promise.reject(error);
  },
);

export default api;
