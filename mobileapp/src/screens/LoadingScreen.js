import React, {useEffect, useMemo, useRef} from 'react';
import {Animated, Easing, StyleSheet, Text, View, StatusBar} from 'react-native';
import {COLORS, SIZES} from '../constants/theme';

const LoadingScreen = () => {
  const letters = useMemo(() => 'AI Sahayak'.split(''), []);
  const sweep = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const letterLoop = Animated.loop(
      Animated.timing(sweep, {
        toValue: letters.length,
        duration: 2600,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    letterLoop.start();
    pulseLoop.start();

    return () => {
      letterLoop.stop();
      pulseLoop.stop();
      sweep.stopAnimation();
      pulse.stopAnimation();
    };
  }, [letters.length, pulse, sweep]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.logoRow}>
        {letters.map((char, index) => {
          const color = sweep.interpolate({
            inputRange: [index - 1, index, index + 1],
            outputRange: ['rgba(255,255,255,0.35)', '#FFFFFF', 'rgba(255,255,255,0.35)'],
            extrapolate: 'clamp',
          });

          const translateY = sweep.interpolate({
            inputRange: [index - 0.6, index, index + 0.6],
            outputRange: [0, -8, 0],
            extrapolate: 'clamp',
          });

          return (
            <Animated.Text
              key={`${char}-${index}`}
              style={[
                styles.logoLetter,
                char === ' ' && styles.logoSpace,
                {color, transform: [{translateY}]},
              ]}>
              {char}
            </Animated.Text>
          );
        })}
      </View>

      <Animated.Text
        style={[
          styles.subtitle,
          {
            transform: [{translateY: pulse.interpolate({inputRange: [0, 1], outputRange: [0, -4]})}],
            opacity: pulse.interpolate({inputRange: [0, 1], outputRange: [0.5, 1]}),
          },
        ]}>
        Preparing your experience…
      </Animated.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1F4CD5',
    paddingHorizontal: SIZES.padding * 2,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  logoLetter: {
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#FFFFFF',
  },
  logoSpace: {
    width: 12,
  },
  subtitle: {
    marginTop: SIZES.padding,
    fontSize: SIZES.body,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
  },
});

export default LoadingScreen;
