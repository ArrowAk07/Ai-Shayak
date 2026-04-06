import React, {useEffect, useState} from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {useDispatch, useSelector} from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Screens
import LoadingScreen from '../screens/LoadingScreen';
import LoginScreen from '../screens/Caregiver/Auth/LoginScreen';
import SignUpScreen from '../screens/Caregiver/Auth/SignUpScreen';
import DashboardScreen from '../screens/Caregiver/DashboardScreen';
import AddMedScreen from '../screens/Caregiver/Medication/AddMedScreen';
import EditMedScreen from '../screens/Caregiver/Medication/EditMedScreen';
import AdherenceLogScreen from '../screens/Caregiver/AdherenceLogScreen';
import HomeScreen from '../screens/Elder/HomeScreen';
import ReminderScreen from '../screens/Elder/ReminderScreen';
import ElderLoginScreen from '../screens/Elder/ElderLoginScreen'; 
import api from '../api/api';
import {setCredentials} from '../store/reducers/authSlice';

const Stack = createStackNavigator();

const MIN_SPLASH_MS = 1500;

const AppNavigator = () => {
  const dispatch = useDispatch();
  const {isAuthenticated, user} = useSelector(state => state.auth);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      const startTime = Date.now();
      let hydrated = false;
      try {
        const token = await AsyncStorage.getItem('authToken');
        if (token) {
          const response = await api.get('/auth/me');
          if (isMounted && response?.data) {
            dispatch(setCredentials({user: response.data, token}));
            hydrated = true;
          }
        }
      } catch (error) {
        await AsyncStorage.removeItem('authToken');
        if (__DEV__) {
          console.warn('Auth bootstrap failed:', error?.message || error);
        }
      } finally {
        const elapsed = Date.now() - startTime;
        if (elapsed < MIN_SPLASH_MS) {
          await new Promise(resolve => setTimeout(resolve, MIN_SPLASH_MS - elapsed));
        }
        if (isMounted && !hydrated) {
          dispatch(setCredentials({user: null, token: null}));
        }
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    };

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  if (isBootstrapping) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="SignUp" component={SignUpScreen} />
        <Stack.Screen
          name="ElderLogin"
          component={ElderLoginScreen}
          options={{title: 'Elder Login', headerShown: true}}
        />
      </Stack.Navigator>
    );
  }

  // Elder's navigation
  if (user?.role === 'elder') {
    return (
      <Stack.Navigator
        screenOptions={{
          headerShown: true,
        }}>
        <Stack.Screen 
          name="Home" 
          component={HomeScreen}
          options={{title: 'AI Sahayak'}}
        />
        <Stack.Screen 
          name="Reminder" 
          component={ReminderScreen}
          options={{title: 'Medication Reminder'}}
        />
      </Stack.Navigator>
    );
  }

  // Caregiver's navigation
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
      }}>
      <Stack.Screen 
        name="Dashboard" 
        component={DashboardScreen}
        options={{title: 'Dashboard'}}
      />
      <Stack.Screen 
        name="AddMedication" 
        component={AddMedScreen}
        options={{title: 'Add Medication'}}
      />
      <Stack.Screen 
        name="EditMedication" 
        component={EditMedScreen}
        options={{title: 'Edit Medication'}}
      />
      <Stack.Screen 
        name="AdherenceLog" 
        component={AdherenceLogScreen}
        options={{title: 'Adherence Log'}}
      />
    </Stack.Navigator>
  );
};

export default AppNavigator;
