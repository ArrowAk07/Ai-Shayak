import {configureStore} from '@reduxjs/toolkit';
import authReducer from './reducers/authSlice';
import medicationReducer from './reducers/medicationSlice';
import adherenceReducer from './reducers/adherenceSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    medication: medicationReducer,
    adherence: adherenceReducer,
  },
});
