export const COLORS = {
  // Primary colors
  primary: '#4A90E2',
  primaryDark: '#357ABD',
  primaryLight: '#7AB3F5',
  
  // Secondary colors
  secondary: '#50C878',
  secondaryDark: '#3DA861',
  secondaryLight: '#7FDB9F',
  
  // Alert colors
  success: '#4CAF50',
  warning: '#FFC107',
  error: '#F44336',
  info: '#2196F3',
  
  // Neutral colors
  white: '#FFFFFF',
  black: '#000000',
  gray: '#9E9E9E',
  lightGray: '#F5F5F5',
  darkGray: '#616161',
  
  // Background colors
  background: '#FAFAFA',
  surface: '#FFFFFF',
  
  // Text colors
  textPrimary: '#212121',
  textSecondary: '#757575',
  textDisabled: '#BDBDBD',
};

export const SIZES = {
  // Font sizes (larger for elders)
  h1: 32,
  h2: 28,
  h3: 24,
  h4: 20,
  body: 18,
  small: 14,
  tiny: 12,
  
  // Spacing
  padding: 16,
  margin: 16,
  borderRadius: 8,
  
  // Button sizes
  buttonHeight: 56,
  buttonPadding: 16,
  
  // Icon sizes
  iconSmall: 20,
  iconMedium: 28,
  iconLarge: 36,
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  light: 'System',
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4.65,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5.84,
    elevation: 6,
  },
};

export default {
  COLORS,
  SIZES,
  FONTS,
  SHADOWS,
};
