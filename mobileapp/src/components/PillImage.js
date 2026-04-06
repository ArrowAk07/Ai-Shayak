import React from 'react';
import {View, Image, StyleSheet, Text} from 'react-native';
import {COLORS, SIZES, SHADOWS} from '../constants/theme';

const PillImage = ({imageUri, size = 'large', style}) => {
  const getSize = () => {
    switch (size) {
      case 'small':
        return 80;
      case 'medium':
        return 120;
      case 'large':
        return 200;
      default:
        return 120;
    }
  };

  const imageSize = getSize();

  return (
    <View style={[styles.container, style]}>
      {imageUri ? (
        <Image
          source={{uri: imageUri}}
          style={[
            styles.image,
            {width: imageSize, height: imageSize},
          ]}
          resizeMode="contain"
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            {width: imageSize, height: imageSize},
          ]}>
          <Text style={styles.placeholderText}>No Image</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    borderRadius: SIZES.borderRadius,
    ...SHADOWS.medium,
  },
  placeholder: {
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.borderRadius,
    borderWidth: 2,
    borderColor: COLORS.gray,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: COLORS.gray,
    fontSize: SIZES.body,
  },
});

export default PillImage;
