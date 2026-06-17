import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  TextInput, ScrollView, SafeAreaView,
  Animated, Easing, useWindowDimensions, Platform, StatusBar,
} from 'react-native';
import Svg, { Path, Circle, G, Text as SvgText } from 'react-native-svg';
import { COLORS, CHIP_COLORS, WHEEL_COLORS } from '../constants';

const DEFAULT_NAMES = ['김민준', '이서연', '박지훈', '최수아', '정도윤', '강하은'];

function polarToXY(deg, radius, half) {
  const rad = (deg - 90) * (Math.PI / 180);
  return { x: half + radius * Math.cos(rad), y: half + radius * Math.sin(rad) };
}

function buildSlicePath(startDeg, sliceDeg, half, r) {
  // 1명일 때 (360도): 완전한 원으로 그리기
  if (sliceDeg >= 359) {
    return `M ${half} ${half - r} A ${r} ${r} 0 1 1 ${half - 0.001} ${half - r} Z`;
  }
  const start = polarToXY(startDeg, r, half);
  const end = polarToXY(startDeg + sliceDeg, r, half);
  const large = sliceDeg > 180 ? 1 : 0;
  return `M ${half} ${half} L ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y} Z`;
}

export default function SpinWheelScreen({ navigation }) {
  const { width: screenW } = useWindowDimensions();

  // 수정 1: 휠 크기를 화면 너비에 맞게 동적 계산
  const SIZE = screenW - 48;
  const HALF = SIZE / 2;
  const R = HALF - 5;

  const [names, setNames] = useState(DEFAULT_NAMES);
  const [inputVal, setInputVal] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [history, setHistory] = useState([]);
  const rotAnim = useRef(new Animated.Value(0)).current;
  const totalDeg = useRef(0);
  const scrollRef = useRef(null);

  const spin = () => {
    if (spinning || names.length < 2) return;
    setWinner(null);
    setSpinning(true);
    const extra = (5 + Math.floor(Math.random() * 5)) * 360;
    const rand = Math.random() * 360;
    const target = totalDeg.current + extra + rand;

    Animated.timing(rotAnim, {
      toValue: target,
      duration: 3600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      totalDeg.current = target;
      setSpinning(false);
      if (names.length === 1) {
        setWinner(names[0]);
        setHistory(prev => [{ name: names[0], time: new Date().toLocaleTimeString('ko-KR') }, ...prev.slice(0, 4)]);
        setTimeout(() => { scrollRef.current?.scrollToEnd({ animated: true }); }, 300);
        return;
      }
      const sliceDeg = 360 / names.length;
      const norm = ((-target) % 360 + 360) % 360;
      const idx = Math.floor(norm / sliceDeg) % names.length;
      const w = names[idx];
      setWinner(w);
      setHistory(prev => [
        { name: w, time: new Date().toLocaleTimeString('ko-KR') },
        ...prev.slice(0, 4),
      ]);
      // 당첨자 카드 + 초기화 버튼이 보이도록 자동 스크롤
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 300);
    });
  };

  const addName = () => {
    const v = inputVal.trim();
    if (!v || names.includes(v) || names.length >= 10) return;
    setNames(prev => [...prev, v]);
    setInputVal('');
    setWinner(null);
  };

  const removeName = (name) => {
    setNames(prev => prev.filter(n => n !== name));
    setWinner(null);
  };

  const reset = () => {
    setNames([]);
    setWinner(null);
    setHistory([]);
    totalDeg.current = 0;
    rotAnim.setValue(0);
  };

  const rotate = rotAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  const n = names.length;
  const sliceDeg = n > 0 ? 360 / n : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backTxt}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🎡 룰렛 돌리기</Text>
        </View>

        <View style={styles.body}>
          <View style={styles.chips}>
            {names.map((name, i) => {
              // 룰렛 슬라이스와 같은 색으로 칩을 채워 시각적으로 매칭
              const wheelColor = WHEEL_COLORS[i % WHEEL_COLORS.length];
              return (
                <TouchableOpacity
                  key={name}
                  style={[styles.chip, { backgroundColor: wheelColor, borderColor: wheelColor }]}
                  onPress={() => removeName(name)}
                >
                  <Text style={[styles.chipText, { color: '#fff' }]}>{name} ×</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={inputVal}
              onChangeText={setInputVal}
              onSubmitEditing={addName}
              placeholder="이름 추가 (최대 10명)"
              placeholderTextColor={COLORS.brownFaint}
              maxLength={8}
              editable={names.length < 10}
            />
            <TouchableOpacity
              style={[styles.addBtn, (!inputVal.trim() || names.length >= 10) && styles.addBtnOff]}
              onPress={addName}
              disabled={!inputVal.trim() || names.length >= 10}
            >
              <Text style={styles.addBtnText}>추가</Text>
            </TouchableOpacity>
          </View>

          {/* 수정 3: 휠 영역 — 위아래 여백 균형 + 중앙 정렬 */}
          <View style={styles.wheelOuter}>

            {/* 수정 2: 화살표 — 더 크고 두껍게, 휠과 간격 확보 */}
            <View style={styles.pointerWrap}>
              <View style={styles.pointerTriangle} />
              <View style={styles.pointerStem} />
            </View>

            <Animated.View style={{ transform: [{ rotate }] }}>
              <Svg width={SIZE} height={SIZE}>
                {n === 0 ? (
                  <>
                    <Circle cx={HALF} cy={HALF} r={R} fill="#F0E4D0" stroke="#E8C89A" strokeWidth={2} />
                    <SvgText
                      x={HALF}
                      y={HALF - 6}
                      fill="#B09060"
                      fontSize={15}
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      이름을 추가해주세요
                    </SvgText>
                    <SvgText
                      x={HALF}
                      y={HALF + 18}
                      fill="#C09060"
                      fontSize={12}
                      textAnchor="middle"
                    >
                      위 입력창에서 추가할 수 있어요
                    </SvgText>
                  </>
                ) : names.map((name, i) => {
                  const color = WHEEL_COLORS[i % WHEEL_COLORS.length];
                  const startDeg = i * sliceDeg;
                  const midDeg = startDeg + sliceDeg / 2;
                  // 텍스트를 조각 중심선의 중간 지점에 직선으로 배치
                  const textR = R * 0.58;
                  // 1명(360도)일 때는 휠 상단 중앙에 똑바로
                  const pos = sliceDeg >= 359
                    ? { x: HALF, y: HALF - textR }
                    : polarToXY(midDeg, textR, HALF);
                  // 글자를 조각 중심 방향(반지름 방향)으로 회전.
                  // 아래쪽 절반(90~270도)은 +180 보정해 뒤집힘 방지 → 항상 똑바로
                  const norm = ((midDeg % 360) + 360) % 360;
                  let rotation = midDeg;
                  if (norm > 90 && norm < 270) rotation = midDeg + 180;
                  if (sliceDeg >= 359) rotation = 0;
                  const fontSize = n > 7 ? 11 : n > 5 ? 13 : 14;
                  return (
                    <G key={name}>
                      <Path d={buildSlicePath(startDeg, sliceDeg, HALF, R)} fill={color} stroke="white" strokeWidth={2.5} />
                      <SvgText
                        x={pos.x}
                        y={pos.y}
                        fill="white"
                        fontSize={fontSize}
                        fontWeight="700"
                        textAnchor="middle"
                        alignmentBaseline="central"
                        rotation={rotation}
                        origin={`${pos.x}, ${pos.y}`}
                      >
                        {name}
                      </SvgText>
                    </G>
                  );
                })}
                {/* 중앙 원 — 이름이 있을 때만 */}
                {n > 0 && <Circle cx={HALF} cy={HALF} r={24} fill="white" stroke="#e0e0e0" strokeWidth={2} />}
                {n > 0 && <Circle cx={HALF} cy={HALF} r={10} fill="#bbb" />}
              </Svg>
            </Animated.View>
          </View>

          <TouchableOpacity
            style={[styles.mainBtn, spinning && styles.mainBtnBusy]}
            onPress={spin}
            disabled={spinning || names.length < 1}
            activeOpacity={0.85}
          >
            <Text style={[styles.mainBtnText, spinning && styles.mainBtnTextBusy]}>
              {spinning ? '돌리는 중...' : winner ? '다시 돌리기!' : '돌리기!'}
            </Text>
          </TouchableOpacity>

          {/* 수정 3: 당첨자 카드 — 커피 테마 색상으로 통일 */}
          {winner && (
            <View style={styles.winnerCard}>
              <Text style={styles.winnerLabel}>오늘의 커피 당번 ☕</Text>
              <Text style={styles.winnerName}>{winner}님이 쏩니다!</Text>
              <Text style={styles.winnerMsg}>맛있는 커피 한 잔 부탁드려요 😄</Text>
            </View>
          )}

          {history.length > 0 && (
            <View>
              <Text style={styles.histLabel}>최근 당첨 기록</Text>
              {history.map((h, i) => (
                <View key={i} style={styles.histRow}>
                  <Text style={[styles.histName, i === 0 && styles.histNameBold]}>{h.name}님</Text>
                  <Text style={styles.histTime}>{h.time}</Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity style={styles.resetBtn} onPress={reset}>
            <Text style={styles.resetBtnText}>초기화</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 20,
    paddingTop: (Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0) + 16,
    paddingBottom: 12,
    borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.inputBorder,
    backgroundColor: '#FEF0E0', alignItems: 'center', justifyContent: 'center',
  },
  backTxt: { fontSize: 22, color: COLORS.brownMid, lineHeight: 26 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: COLORS.brown },
  body: {
    padding: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  chips: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6,
    marginBottom: 10, alignSelf: 'stretch',
  },
  chip: { borderRadius: 20, borderWidth: 1.5, paddingVertical: 5, paddingHorizontal: 13 },
  chipText: { fontSize: 13, fontWeight: '600' },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 16, alignSelf: 'stretch' },
  input: {
    flex: 1, fontSize: 14, paddingVertical: 10, paddingHorizontal: 14,
    borderWidth: 0.5, borderColor: COLORS.inputBorder,
    borderRadius: 10, backgroundColor: COLORS.inputBg, color: COLORS.brown,
  },
  addBtn: {
    paddingHorizontal: 18, borderWidth: 1.5, borderColor: '#E8A96A',
    borderRadius: 10, backgroundColor: '#FDE8D0', justifyContent: 'center',
  },
  addBtnOff: { opacity: 0.4 },
  addBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.brownMid },

  // 수정 3: 휠 영역 위아래 여백 균형
  wheelOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 20,
    position: 'relative',
  },

  // 수정 2: 화살표 — 삼각형 + 짧은 기둥으로 더 명확하게
  pointerWrap: {
    position: 'absolute',
    top: -18,
    zIndex: 10,
    alignItems: 'center',
  },
  pointerTriangle: {
    width: 0, height: 0,
    borderLeftWidth: 14, borderLeftColor: 'transparent',
    borderRightWidth: 14, borderRightColor: 'transparent',
    borderTopWidth: 22, borderTopColor: '#E24B4A',
  },
  pointerStem: {
    width: 6, height: 6,
    backgroundColor: '#E24B4A',
    borderRadius: 3,
    marginTop: 1,
  },

  mainBtn: {
    backgroundColor: COLORS.coral, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
    marginBottom: 14, alignSelf: 'stretch',
  },
  mainBtnBusy: { backgroundColor: '#E8D0C0' },
  mainBtnText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  mainBtnTextBusy: { color: '#A07060' },

  // 수정 3: 당첨자 카드 커피 테마
  winnerCard: {
    backgroundColor: COLORS.coffeeBg,
    borderWidth: 2, borderColor: COLORS.coffeeBorder,
    borderRadius: 16, padding: 18,
    alignItems: 'center', marginBottom: 14, alignSelf: 'stretch',
  },
  winnerLabel: { fontSize: 12, color: COLORS.brownLight, marginBottom: 4 },
  winnerName: { fontSize: 24, fontWeight: '700', color: COLORS.brownMid, marginBottom: 4 },
  winnerMsg: { fontSize: 13, color: '#B06030' },

  histLabel: {
    fontSize: 13, fontWeight: '500', color: COLORS.brownLight,
    marginBottom: 8, marginTop: 4, alignSelf: 'stretch',
  },
  histRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 6, borderBottomWidth: 0.5,
    borderBottomColor: '#F0D8BC', alignSelf: 'stretch',
  },
  histName: { fontSize: 13, color: COLORS.brownFaint },
  histNameBold: { color: COLORS.brown, fontWeight: '600' },
  histTime: { fontSize: 13, color: COLORS.brownFaint },
  resetBtn: {
    borderWidth: 1.5, borderColor: COLORS.inputBorder,
    borderRadius: 12, paddingVertical: 12,
    alignItems: 'center', marginTop: 6, alignSelf: 'stretch',
  },
  resetBtnText: { fontSize: 13, color: COLORS.brownLight },
});