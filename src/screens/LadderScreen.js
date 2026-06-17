import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  TextInput, ScrollView, SafeAreaView, Animated,
  useWindowDimensions, Platform, StatusBar,
} from 'react-native';
import { COLORS, CHIP_COLORS } from '../constants';

const DEFAULT_NAMES = ['김민준', '이서연', '박지훈', '최수아'];
const TOP_Y = 56;
const BOT_Y = 290;
const ROWS = 7;
const BH = 28;

function buildLadder(n, colXFn) {
  const rowH = (BOT_Y - TOP_Y) / ROWS;
  const rungs = [];
  for (let r = 0; r < ROWS; r++) {
    const y = TOP_Y + rowH * (r + 0.5);
    const skip = [];
    for (let i = 0; i < n - 1; i++) {
      if (skip.includes(i)) continue;
      if (Math.random() < 0.55) {
        rungs.push({ a: i, b: i + 1, y });
        skip.push(i, i + 1);
      }
    }
  }
  const coffeeCol = Math.floor(Math.random() * n);
  const nb = [];
  for (let i = 0; i < n; i++) {
    let ci = i;
    [...rungs].sort((a, b) => a.y - b.y).forEach(rg => {
      if (rg.a === ci) ci = rg.b;
      else if (rg.b === ci) ci = rg.a;
    });
    nb.push(ci);
  }
  return { rungs, coffeeCol, coffeeNameIdx: nb.indexOf(coffeeCol), n };
}

function getPath(ni, ladder, colXFn) {
  const n = ladder.n;
  const sorted = [...ladder.rungs].sort((a, b) => a.y - b.y);
  let ci = ni;
  const pts = [{ x: colXFn(ci, n), y: TOP_Y }];
  sorted.forEach(rg => {
    if (rg.a === ci || rg.b === ci) {
      pts.push({ x: colXFn(ci, n), y: rg.y });
      const o = rg.a === ci ? rg.b : rg.a;
      pts.push({ x: colXFn(o, n), y: rg.y });
      ci = o;
    }
  });
  pts.push({ x: colXFn(ci, n), y: BOT_Y });
  return { pts, landCol: ci };
}

function LadderView({ names, ladder, revealed, currentTracer, tracerPts, tracerProgress, canvasW }) {
  const n = names.length;
  const PAD = 24;
  const BW = Math.min(44, Math.floor((canvasW - PAD * 2) / n) - 4);
  const colXFn = (i, n) => PAD + i * (canvasW - PAD * 2) / Math.max(n - 1, 1);
  const CH = BOT_Y + BH + 20;

  if (n < 2) return (
    <View style={[{ width: canvasW, height: CH }, { alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: COLORS.brownFaint, fontSize: 13 }}>참여자를 2명 이상 추가해주세요</Text>
    </View>
  );

  // 트레이서 세그먼트
  let segs = [], dotX = 0, dotY = 0;
  if (tracerPts && tracerPts.length > 1 && tracerProgress > 0) {
    let total = 0;
    const raw = [];
    for (let i = 1; i < tracerPts.length; i++) {
      const dx = tracerPts[i].x - tracerPts[i-1].x;
      const dy = tracerPts[i].y - tracerPts[i-1].y;
      const len = Math.sqrt(dx*dx + dy*dy);
      raw.push({ x1: tracerPts[i-1].x, y1: tracerPts[i-1].y, x2: tracerPts[i].x, y2: tracerPts[i].y, len, dx, dy });
      total += len;
    }
    let rem = total * tracerProgress;
    dotX = tracerPts[0].x; dotY = tracerPts[0].y;
    for (const seg of raw) {
      if (rem <= 0) break;
      if (rem >= seg.len) { segs.push(seg); dotX = seg.x2; dotY = seg.y2; rem -= seg.len; }
      else {
        const t = rem / seg.len;
        const ex = seg.x1 + seg.dx * t, ey = seg.y1 + seg.dy * t;
        segs.push({ ...seg, x2: ex, y2: ey }); dotX = ex; dotY = ey; rem = 0;
      }
    }
  }

  return (
    <View style={{ width: canvasW, height: CH, position: 'relative' }}>
      {/* 수직선 */}
      {Array.from({ length: n }).map((_, i) => (
        <View key={`v${i}`} style={{
          position: 'absolute',
          left: colXFn(i, n) - 1.5,
          top: TOP_Y,
          width: 3,
          height: BOT_Y - TOP_Y,
          backgroundColor: COLORS.ladderLine,
          borderRadius: 2,
        }} />
      ))}

      {/* 가로선 (rungs) */}
      {ladder && ladder.rungs.map((rg, i) => {
        const x1 = colXFn(rg.a, n);
        const x2 = colXFn(rg.b, n);
        const left = Math.min(x1, x2);
        const width = Math.abs(x2 - x1);
        return (
          <View key={`rung${i}`} style={{
            position: 'absolute',
            left,
            top: rg.y - 1.5,
            width,
            height: 3,
            backgroundColor: COLORS.ladderRung,
            borderRadius: 2,
          }} />
        );
      })}

      {/* 트레이서 선 */}
      {segs.map((seg, i) => {
        const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
        const len = Math.sqrt(dx*dx + dy*dy);
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        return (
          <View key={`ts${i}`} style={{
            position: 'absolute',
            left: seg.x1,
            top: seg.y1 - 2,
            width: len,
            height: 4,
            backgroundColor: COLORS.tracer,
            borderRadius: 2,
            transformOrigin: 'left center',
            transform: [{ rotate: `${angle}deg` }],
          }} />
        );
      })}

      {/* 트레이서 점 */}
      {tracerPts && tracerProgress > 0 && (
        <>
          <View style={{
            position: 'absolute', left: dotX - 11, top: dotY - 11,
            width: 22, height: 22, borderRadius: 11,
            backgroundColor: COLORS.tracerGlow,
          }} />
          <View style={{
            position: 'absolute', left: dotX - 5, top: dotY - 5,
            width: 10, height: 10, borderRadius: 5,
            backgroundColor: COLORS.tracer,
          }} />
        </>
      )}

      {/* 이름 태그 */}
      {names.map((name, i) => {
        const col = CHIP_COLORS[i % CHIP_COLORS.length];
        const done = ladder && i < currentTracer;
        const active = ladder && i === currentTracer;
        const x = colXFn(i, n);
        return (
          <View key={`nm${i}`} style={{
            position: 'absolute',
            left: x - BW / 2,
            top: 8,
            width: BW,
            height: BH,
            borderRadius: 8,
            backgroundColor: done ? '#E0D8CC' : col.bg,
            borderWidth: active ? 2 : 1.5,
            borderColor: done ? '#C8BCA8' : col.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Text style={{
              fontSize: n > 4 ? 10 : 12,
              color: done ? '#A89880' : col.text,
              fontWeight: active ? '700' : '500',
            }} numberOfLines={1}>{name}</Text>
          </View>
        );
      })}

      {/* 하단 박스 */}
      {Array.from({ length: n }).map((_, i) => {
        const isRev = revealed[i];
        const isCoffee = ladder && i === ladder.coffeeCol;
        const x = colXFn(i, n);
        return (
          <View key={`bx${i}`} style={{
            position: 'absolute',
            left: x - BW / 2,
            top: BOT_Y + 8,
            width: BW,
            height: BH,
            borderRadius: 8,
            backgroundColor: !isRev ? '#F0E4D0' : isCoffee ? '#FFF0D8' : '#F0FFF4',
            borderWidth: isCoffee && isRev ? 2 : 1.5,
            borderColor: !isRev ? '#D4B88A' : isCoffee ? '#E8A030' : '#7DC87D',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Text style={{ fontSize: 14 }}>{!isRev ? '?' : isCoffee ? '☕' : '😊'}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function LadderScreen({ navigation }) {
  const { width: screenW } = useWindowDimensions();
  const canvasW = screenW - 40; // 양쪽 패딩 20씩

  const colXFn = useCallback((i, n) => {
    const PAD = 24;
    return PAD + i * (canvasW - PAD * 2) / Math.max(n - 1, 1);
  }, [canvasW]);

  const [names, setNames] = useState(DEFAULT_NAMES);
  const [inputVal, setInputVal] = useState('');
  const [gameState, setGameState] = useState('idle');
  const [ladder, setLadder] = useState(null);
  const [revealed, setRevealed] = useState([]);
  const [currentTracer, setCurrentTracer] = useState(-1);
  const [tracerProgress, setTracerProgress] = useState(0);
  const [activePts, setActivePts] = useState(null);
  const [winner, setWinner] = useState(null);
  const [safeResult, setSafeResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [statusText, setStatusText] = useState('게임 시작 버튼을 눌러주세요');
  const [statusAnim, setStatusAnim] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const queueRef = useRef([]);
  const ladderRef = useRef(null);
  const revealedRef = useRef([]);
  const namesRef = useRef(names);

  const addName = () => {
    const v = inputVal.trim();
    if (!v || names.includes(v) || names.length >= 6) return;
    const n2 = [...names, v];
    setNames(n2); namesRef.current = n2; setInputVal('');
    if (gameState !== 'idle') resetGame();
  };

  const removeName = (name) => {
    const n2 = names.filter(n => n !== name);
    setNames(n2); namesRef.current = n2;
    if (gameState !== 'idle') resetGame();
  };

  const resetGame = () => {
    progressAnim.stopAnimation(); progressAnim.setValue(0);
    setGameState('idle'); setLadder(null); ladderRef.current = null;
    setRevealed([]); revealedRef.current = []; setCurrentTracer(-1);
    setTracerProgress(0); setActivePts(null); setWinner(null); setSafeResult(null);
    setStatusText('게임 시작 버튼을 눌러주세요'); setStatusAnim(false); queueRef.current = [];
  };

  const resetAll = () => {
    setNames([]); namesRef.current = [];
    setHistory([]); resetGame();
  };

  const runTracer = useCallback((nameIdx, curNames) => {
    const ldr = ladderRef.current;
    if (!ldr) return;
    setCurrentTracer(nameIdx);
    const { pts, landCol } = getPath(nameIdx, ldr, colXFn);
    setActivePts(pts); setTracerProgress(0);
    setStatusText(`${curNames[nameIdx]}님의 차례...`); setStatusAnim(true); setSafeResult(null);
    progressAnim.setValue(0);
    const listener = progressAnim.addListener(({ value }) => setTracerProgress(value));
    Animated.timing(progressAnim, { toValue: 1, duration: 2200, useNativeDriver: false }).start(({ finished }) => {
      progressAnim.removeListener(listener);
      if (!finished) return;
      const isCoffee = landCol === ldr.coffeeCol;
      const newRev = [...revealedRef.current];
      newRev[landCol] = true;
      revealedRef.current = newRev; setRevealed([...newRev]);
      setTimeout(() => {
        if (isCoffee) {
          setWinner(curNames[nameIdx]);
          setStatusText(`☕ ${curNames[nameIdx]}님이 커피를 삽니다!`); setStatusAnim(true);
          setGameState('done');
          setHistory(prev => [{ name: curNames[nameIdx], time: new Date().toLocaleTimeString('ko-KR') }, ...prev.slice(0, 4)]);
        } else {
          setSafeResult(curNames[nameIdx]);
          setStatusText(`${curNames[nameIdx]}님은 안전! 😊`); setStatusAnim(false);
          setTimeout(() => {
            setSafeResult(null);
            if (queueRef.current.length > 0) runTracer(queueRef.current.shift(), curNames);
          }, 1200);
        }
      }, 200);
    });
  }, [progressAnim, colXFn]);

  const startGame = () => {
    if (names.length < 2) return;
    const ldr = buildLadder(names.length, colXFn);
    ladderRef.current = ldr;
    const initRev = new Array(names.length).fill(false);
    revealedRef.current = initRev;
    setLadder(ldr); setRevealed(initRev); setGameState('running');
    setWinner(null); setSafeResult(null); setStatusText('사다리 시작!'); setStatusAnim(true);
    const q = names.map((_, i) => i); queueRef.current = q.slice(1);
    setTimeout(() => runTracer(q[0], names), 500);
  };

  const mainAction = () => {
    if (gameState === 'idle') startGame();
    else if (gameState === 'done') resetGame();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backTxt}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🪜 사다리 타기</Text>
        </View>

        <View style={styles.body}>
          <View style={styles.chips}>
            {names.map((name, i) => {
              const col = CHIP_COLORS[i % CHIP_COLORS.length];
              return (
                <TouchableOpacity key={name} style={[styles.chip, { backgroundColor: col.bg, borderColor: col.border }]} onPress={() => removeName(name)}>
                  <Text style={[styles.chipText, { color: col.text }]}>{name} ×</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input} value={inputVal} onChangeText={setInputVal}
              onSubmitEditing={addName} placeholder="이름 추가 (최대 6명)"
              placeholderTextColor={COLORS.brownFaint} maxLength={6} editable={names.length < 6}
            />
            <TouchableOpacity style={[styles.addBtn, (!inputVal.trim() || names.length >= 6) && styles.addBtnOff]} onPress={addName} disabled={!inputVal.trim() || names.length >= 6}>
              <Text style={styles.addBtnText}>추가</Text>
            </TouchableOpacity>
          </View>

          {/* 사다리 캔버스 — 화면 너비에 맞게 */}
          <View style={[styles.canvasWrap, { width: canvasW }]}>
            <LadderView
              names={names} ladder={ladder} revealed={revealed}
              currentTracer={currentTracer} tracerPts={activePts}
              tracerProgress={tracerProgress} canvasW={canvasW}
            />
          </View>

          <View style={styles.statusBar}>
            <Text style={[styles.statusTxt, statusAnim && styles.statusTxtAnim]}>{statusText}</Text>
          </View>

          {winner && (
            <View style={styles.winnerCard}>
              <Text style={styles.winnerLabel}>오늘의 커피 당번 ☕</Text>
              <Text style={styles.winnerName}>{winner}님이 쏩니다!</Text>
              <Text style={styles.winnerMsg}>맛있는 커피 한 잔 부탁드려요 😄</Text>
            </View>
          )}
          {safeResult && (
            <View style={styles.safeCard}>
              <Text style={styles.safeLabel}>결과</Text>
              <Text style={styles.safeName}>{safeResult}님은 안전!</Text>
              <Text style={styles.safeMsg}>다음 사람 차례입니다 👀</Text>
            </View>
          )}

          <TouchableOpacity style={[styles.mainBtn, gameState === 'running' && styles.mainBtnBusy]} onPress={mainAction} disabled={gameState === 'running'} activeOpacity={0.85}>
            <Text style={[styles.mainBtnText, gameState === 'running' && styles.mainBtnTextBusy]}>
              {gameState === 'idle' ? '사다리 시작!' : gameState === 'running' ? '진행 중...' : '다시 하기!'}
            </Text>
          </TouchableOpacity>

          {history.length > 0 && (
            <View style={{ marginBottom: 14 }}>
              <Text style={styles.histLabel}>최근 당첨 기록</Text>
              {history.map((h, i) => (
                <View key={i} style={styles.histRow}>
                  <Text style={[styles.histName, i === 0 && styles.histNameBold]}>{h.name}님</Text>
                  <Text style={styles.histTime}>{h.time}</Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity style={styles.resetBtn} onPress={resetAll}>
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
    paddingTop: (Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0) + 24,
    paddingBottom: 14,
    borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.inputBorder,
    backgroundColor: '#FEF0E0', alignItems: 'center', justifyContent: 'center',
  },
  backTxt: { fontSize: 22, color: COLORS.brownMid, lineHeight: 26 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: COLORS.brown },
  body: { padding: 20, paddingBottom: 40, alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12, alignSelf: 'stretch' },
  chip: { borderRadius: 20, borderWidth: 1.5, paddingVertical: 5, paddingHorizontal: 13 },
  chipText: { fontSize: 13 },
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
  canvasWrap: {
    borderRadius: 16, overflow: 'hidden',
    borderWidth: 1.5, borderColor: COLORS.border,
    marginBottom: 14, backgroundColor: '#FFFCF8',
  },
  statusBar: { minHeight: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  statusTxt: { fontSize: 13, color: COLORS.brownLight, textAlign: 'center' },
  statusTxtAnim: { color: COLORS.brownMid, fontWeight: '600' },
  winnerCard: {
    backgroundColor: COLORS.coffeeBg, borderWidth: 2, borderColor: COLORS.coffeeBorder,
    borderRadius: 16, padding: 18, alignItems: 'center', marginBottom: 14, alignSelf: 'stretch',
  },
  winnerLabel: { fontSize: 12, color: COLORS.brownLight, marginBottom: 4 },
  winnerName: { fontSize: 24, fontWeight: '700', color: COLORS.brownMid, marginBottom: 4 },
  winnerMsg: { fontSize: 13, color: '#B06030' },
  safeCard: {
    backgroundColor: COLORS.greenFaint, borderWidth: 1.5, borderColor: COLORS.greenBorder,
    borderRadius: 16, padding: 18, alignItems: 'center', marginBottom: 14, alignSelf: 'stretch',
  },
  safeLabel: { fontSize: 12, color: '#3B7A3B', marginBottom: 4 },
  safeName: { fontSize: 24, fontWeight: '700', color: COLORS.green, marginBottom: 4 },
  safeMsg: { fontSize: 13, color: '#4A8A4A' },
  mainBtn: {
    backgroundColor: COLORS.amber, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginBottom: 10, alignSelf: 'stretch',
  },
  mainBtnBusy: { backgroundColor: '#E8D8C0' },
  mainBtnText: { fontSize: 17, fontWeight: '600', color: COLORS.white },
  mainBtnTextBusy: { color: '#A08060' },
  histLabel: { fontSize: 13, fontWeight: '500', color: COLORS.brownLight, marginBottom: 8 },
  histRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: '#F0D8BC',
  },
  histName: { fontSize: 13, color: COLORS.brownFaint },
  histNameBold: { color: COLORS.brown, fontWeight: '600' },
  histTime: { fontSize: 13, color: COLORS.brownFaint },
  resetBtn: {
    borderWidth: 1.5, borderColor: COLORS.inputBorder,
    borderRadius: 12, paddingVertical: 12, alignItems: 'center',
    marginTop: 6, alignSelf: 'stretch',
  },
  resetBtnText: { fontSize: 13, color: COLORS.brownLight },
});