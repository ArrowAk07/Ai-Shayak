import React from 'react';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../constants/theme';

const Card = ({children, onPress, style}) => {
  const CardComponent = onPress ? TouchableOpacity : View;

  return (
    <CardComponent
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}>
      {children}
    </CardComponent>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    marginVertical: 8,
    marginHorizontal: 16,
    ...SHADOWS.medium,
  },
});

export default Card;
