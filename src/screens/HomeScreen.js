import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, SafeAreaView,
} from 'react-native';
import { COLORS } from '../constants';

export default function HomeScreen({ navigation }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* 배경 장식 */}
        <View style={styles.decoWrap} pointerEvents="none">
          {[
            { top: '6%',  left: '4%',   size: 40 },
            { top: '10%', right: '6%',  size: 32 },
            { bottom: '14%', left: '7%',  size: 26 },
            { bottom: '10%', right: '5%', size: 34 },
            { top: '44%', left: '2%',   size: 20 },
            { top: '40%', right: '2%',  size: 18 },
          ].map((pos, i) => (
            <Text key={i} style={[styles.deco, {
              fontSize: pos.size,
              top: pos.top, left: pos.left,
              right: pos.right, bottom: pos.bottom,
            }]}>☕</Text>
          ))}
        </View>

        {/* 메인 콘텐츠 — 수직 중앙 */}
        <Animated.View style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
        ]}>

          {/* 커피컵 아이콘 */}
          <Animated.Text style={[styles.bigIcon, { transform: [{ scale: pulseAnim }] }]}>
            ☕
          </Animated.Text>

          {/* 타이틀 */}
          <Text style={styles.title}>커피 누가 쏴?</Text>
          <Text style={styles.subtitle}>오늘 커피 당번을 재미있게 정해보세요</Text>

          {/* 구분선 */}
          <View style={styles.divider} />

          {/* 힌트 */}
          <Text style={styles.hint}>게임 방식을 선택해주세요</Text>

          {/* 버튼 그룹 */}
          <View style={styles.btnGroup}>

            <TouchableOpacity
              style={[styles.gameBtn, styles.ladderBtn]}
              onPress={() => navigation.navigate('Ladder')}
              activeOpacity={0.82}
            >
              <View style={[styles.btnIco, { backgroundColor: '#F5C897' }]}>
                <Text style={styles.btnIcoText}>🪜</Text>
              </View>
              <View style={styles.btnTxt}>
                <Text style={[styles.btnName, { color: '#7A3A10' }]}>사다리 타기</Text>
                <Text style={[styles.btnDesc, { color: '#B06030' }]}>선을 따라가면 결과가 나와요</Text>
              </View>
              <Text style={[styles.btnArrow, { color: '#7A3A10' }]}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.gameBtn, styles.spinBtn]}
              onPress={() => navigation.navigate('SpinWheel')}
              activeOpacity={0.82}
            >
              <View style={[styles.btnIco, { backgroundColor: '#BDD4F8' }]}>
                <Text style={styles.btnIcoText}>🎡</Text>
              </View>
              <View style={styles.btnTxt}>
                <Text style={[styles.btnName, { color: '#0C3A7A' }]}>룰렛 돌리기</Text>
                <Text style={[styles.btnDesc, { color: '#3060B0' }]}>휠을 돌려서 당번을 뽑아요</Text>
              </View>
              <Text style={[styles.btnArrow, { color: '#0C3A7A' }]}>›</Text>
            </TouchableOpacity>

          </View>

          {/* 푸터 */}
          <Text style={styles.footer}>☕ 공정하고 투명한 커피 당번 선정</Text>

        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F5EDE0',
  },
  container: {
    flex: 1,
    margin: 14,
    backgroundColor: COLORS.bg,
    borderRadius: 28,
    borderWidth: 0.5,
    borderColor: COLORS.border,
    overflow: 'hidden',
    // 핵심: 수직 중앙 정렬
    justifyContent: 'center',
    alignItems: 'center',
  },
  decoWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  deco: {
    position: 'absolute',
    opacity: 0.10,
  },
  content: {
    width: '100%',
    paddingHorizontal: 28,
    paddingVertical: 20,
    alignItems: 'center',
  },
  bigIcon: {
    fontSize: 72,
    marginBottom: 16,
    textAlign: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: COLORS.brown,
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.brownLight,
    textAlign: 'center',
    marginBottom: 20,
  },
  divider: {
    width: 48,
    height: 1,
    backgroundColor: '#E8C89A',
    borderRadius: 1,
    marginBottom: 16,
  },
  hint: {
    fontSize: 13,
    color: '#A07040',
    textAlign: 'center',
    marginBottom: 28,
  },
  btnGroup: {
    width: '100%',
    gap: 14,
    marginBottom: 32,
  },
  gameBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  ladderBtn: {
    backgroundColor: '#FDE8D0',
    borderColor: '#E8A96A',
  },
  spinBtn: {
    backgroundColor: '#E8F0FE',
    borderColor: '#7AACF0',
  },
  btnIco: {
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  btnIcoText: { fontSize: 26 },
  btnTxt: { flex: 1 },
  btnName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 3,
  },
  btnDesc: { fontSize: 12 },
  btnArrow: {
    fontSize: 24,
    opacity: 0.4,
  },
  footer: {
    fontSize: 12,
    color: COLORS.brownFaint,
    textAlign: 'center',
  },
});