import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Card, Pill } from '../components/Bits';
import { Button } from '../components/Button';
import { Label } from '../components/Controls';
import { DayPair } from '../components/DayPair';
import { FeelGlyph } from '../components/FeelGlyph';
import { RangeBar } from '../components/FarView';
import { Icon } from '../components/Icon';
import { Mark } from '../components/Logo';
import { Screen } from '../components/Screen';
import { SensorMini } from '../components/Sensors';
import { Txt } from '../components/Txt';
import { alertModel, fmtHour, inQuietHours } from '../calibration/alerts';
import { postureScore } from '../calibration/checks';
import { readingQuality } from '../calibration/quality';
import { FEEL_LABEL, compareToUsual, feelNote, fmtDuration, gapCount, heaviestWindow, measuredMin, sampleWeek } from '../history/week';
import { scenario } from '../sensors/mock/scenario';
import { LOW_BATTERY } from '../sensors/types';
import { app, dateKey, logNudge, replyToNudge, setFeeling, updatePrefs, type Feel } from '../state/app';
import { useStore } from '../state/emitter';
import { usePostureFrame, useSensors } from '../state/hooks';
import { mock, sensors } from '../state/services';
import { color, font, radius } from '../theme/tokens';
import { fmtDelay } from './preferences';

/** Nudges point attention inward first. The reading is one tap away, never the headline. */
const NUDGE_LINES = [
  'Notice your shoulders. How do they feel?',
  'Take a breath. Where are you holding on?',
  'Check in with your upper back. Anything to ease?',
];

/** How long a check-in shows the reading and today's data before it folds away again. */
const READING_SECONDS = 45;
/** The pause before any data: one slow breath in and out, noticing the shoulders. */
const BREATHE_MS = 5000;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

type Toast = { kind: 'vibration' | 'notification' | 'info'; text: string; key: number; nudge?: boolean };
type Check = { phase: 'closed' } | { phase: 'breathe' } | { phase: 'reading'; until: number };

/** Home: patterns from today, a check-in on the shirt's reading, how your back feels, sensors, recalibration. */
export default function Home() {
  const state = useStore(app);
  const sc = useStore(scenario);
  const all = useSensors();
  const frame = usePostureFrame(200);
  const { recalibrated } = useLocalSearchParams<{ recalibrated?: string }>();
  const [toast, setToast] = useState<Toast | null>(null);
  const [check, setCheck] = useState<Check>({ phase: 'closed' });
  const slouchSince = useRef<number | null>(null);
  const alerted = useRef(false);
  const nudgeCount = useRef(0);
  const [now, setNow] = useState(Date.now());

  const week = useMemo(() => sampleWeek(), []);
  const today = week[week.length - 1];
  const todayKey = dateKey();

  useEffect(() => {
    mock.ensureReady();
    mock.user.setPose('sitting');
  }, []);
  useEffect(() => {
    if (recalibrated) setToast({ kind: 'info', text: 'Recalibrated. Your new posture is saved.', key: Date.now() });
  }, [recalibrated]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.nudge ? 12000 : 4500);
    return () => clearTimeout(t);
  }, [toast]);
  // Notice first, then the reading; then it folds away on its own.
  useEffect(() => {
    if (check.phase !== 'breathe') return;
    const t = setTimeout(() => setCheck({ phase: 'reading', until: Date.now() + READING_SECONDS * 1000 }), BREATHE_MS);
    return () => clearTimeout(t);
  }, [check.phase]);
  useEffect(() => {
    if (check.phase === 'reading' && now >= check.until) setCheck({ phase: 'closed' });
  }, [check, now]);

  const { upright, range, point } = alertModel(state);
  const quiet = state.prefs.quietHours && !sc.ignoreQuietHours && inQuietHours(new Date(), state.prefs.quietStart, state.prefs.quietEnd);
  const delayMs = (state.prefs.delaySec * 1000) / (sc.fastAlerts ? 10 : 1);
  const easeMs = sc.fastAlerts ? 60_000 : 20 * 60_000;
  const easeUntil = state.journal.easeUntil;
  const easing = easeUntil != null && now < easeUntil;
  const quality = readingQuality(frame, all);
  const clear = quality.level === 'good';
  const score = frame ? postureScore(frame.tilt) : upright;
  const slouching = clear && score > point;

  // Sustained time past the alert point, on a clear reading → one nudge, then wait for upright again.
  // An unsure reading never nudges: it would be a guess.
  useEffect(() => {
    if (!frame) return;
    setNow(frame.t);
    if (!slouching) {
      if (clear && score < point - range * 0.1) alerted.current = false;
      slouchSince.current = null;
      return;
    }
    if (slouchSince.current == null) slouchSince.current = frame.t;
    if (!alerted.current && !quiet && !easing && frame.t - slouchSince.current >= delayMs) {
      alerted.current = true;
      const type = state.prefs.alertType;
      if (type !== 'notification') sensors.vibrate(1, 'alert');
      logNudge(frame.t);
      const text = NUDGE_LINES[nudgeCount.current++ % NUDGE_LINES.length];
      setToast({ kind: type === 'vibration' ? 'vibration' : 'notification', text, key: frame.t, nudge: true });
    }
  }, [frame]); // eslint-disable-line react-hooks/exhaustive-deps

  const slouchFor = slouchSince.current ? Math.max(0, now - slouchSince.current) : 0;
  const alertIn = Math.max(0, Math.ceil((delayMs - slouchFor) / 1000));
  const low = all.filter((s) => s.connected && s.battery < LOW_BATTERY);

  const reply = (r: 'feltFine' | 'notMe') => {
    replyToNudge(r, easeMs);
    setToast({
      kind: 'info',
      key: Date.now(),
      text: r === 'feltFine' ? `Noted. No nudges for the next ${sc.fastAlerts ? 'minute (sped up for the demo)' : '20 minutes'}.` : 'Thanks. The shirt may have misread you. That helps it learn.',
    });
  };

  // Disagreements: "That's not me" since the last calibration suggests the model is off;
  // repeated "Felt fine" today suggests the alert point is too eager for this person.
  const since = state.calibration.at ?? 0;
  const misreads = state.journal.nudges.filter((n) => n.reply === 'notMe' && n.t > since).length;
  const feltFineToday = state.journal.nudges.filter((n) => n.reply === 'feltFine' && dateKey(new Date(n.t)) === todayKey).length;
  const nudgesToday = today.nudges + state.journal.nudges.filter((n) => dateKey(new Date(n.t)) === todayKey).length;
  const win = heaviestWindow(today);
  const todayFeel = state.journal.feelings[todayKey];
  const todayNote = todayFeel ? feelNote(compareToUsual(today, week), todayFeel) : null;

  const ambient = quiet
    ? `Quiet hours. Nudges are paused until ${fmtHour(state.prefs.quietEnd)}.`
    : easing
      ? `Easing off after you said you felt fine. Nudges are back in ${fmtDuration(Math.max(1, (easeUntil! - now) / 60000))}.`
      : !clear && quality.level === 'unsure'
        ? `${quality.detail} No nudges until the reading is clear.`
        : `Listening quietly. If you stay past your alert point for ${fmtDelay(state.prefs.delaySec)}${sc.fastAlerts ? ' (sped up 10× for this demo)' : ''}, you'll get a nudge.`;

  return (
    <View style={{ flex: 1 }}>
      <Screen gap={18}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View accessible accessibilityRole="header" accessibilityLabel="Poise" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Mark height={26} gap={color.beige} />
            <Txt v="wordmark" style={{ fontSize: 16 }}>
              POISE
            </Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push({ pathname: '/preferences', params: { from: 'home' } })} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.sageMist, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="settings" size={20} stroke={color.deepTide} />
          </Pressable>
        </View>
        <Txt v="h1" accessibilityRole="header">
          {greeting()}
        </Txt>

        <FeelCard feel={state.journal.feelings[todayKey]} note={(f) => feelNote(compareToUsual(today, week), f).text} />

        {/* The reading, and today's data with it, is something you check, not something always on. */}
        <Card style={{ gap: 12, paddingVertical: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Txt v="label">Current sensor reading</Txt>
            <View accessibilityLiveRegion="polite" testID="reading-pill">
              {check.phase === 'reading' && clear ? (
                <Pill label={slouching ? 'Past your alert point' : 'Upright side'} tone={slouching ? 'fix' : 'good'} />
              ) : (
                <Pill label={quality.label} tone={clear ? 'good' : 'quiet'} />
              )}
            </View>
          </View>

          {check.phase === 'closed' && (
            <>
              <Txt v="note" testID="ambient">
                {ambient}
              </Txt>
              <Button testID="check-in" kind="secondary" label="Check in" onPress={() => setCheck({ phase: 'breathe' })} accessibilityHint="A five-second breath, then the shirt's reading and today's data" />
            </>
          )}

          {check.phase === 'breathe' && <Breathe onSkip={() => setCheck({ phase: 'reading', until: Date.now() + READING_SECONDS * 1000 })} />}

          {check.phase === 'reading' && (
            <View style={{ gap: 10 }} testID="reading">
              <RangeBar alertFrac={(point - upright) / range} liveFrac={(score - upright) / range} rangeDeg={range} unsure={!clear} />
              {!clear && (
                <Txt v="note" testID="unsure-detail">
                  {quality.detail}
                </Txt>
              )}
              {clear && slouching && !alerted.current && !quiet && !easing && <Txt v="note">A nudge in {alertIn}s if you stay here.</Txt>}
              <View testID="today-data" style={{ backgroundColor: color.linen, borderWidth: 1, borderColor: color.sand, borderRadius: radius.banner, padding: 14, gap: 10, marginTop: 4 }}>
                <Txt v="overline">Today so far · sample data</Txt>
                <DayPair
                  feel={todayFeel}
                  window={win.label}
                  readMin={measuredMin(today)}
                  nudges={nudgesToday}
                  gaps={gapCount(today)}
                  mismatch={todayFeel && todayNote?.mismatch ? todayNote.text : null}
                  noFeelHint="Answer above"
                  fmtDuration={fmtDuration}
                />
              </View>
              <Pressable testID="look-back" accessibilityRole="link" onPress={() => router.push('/history')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44 }}>
                <Txt v="labelSm" style={{ color: color.deepSage }}>Look back over your week</Txt>
                <View style={{ transform: [{ rotate: '180deg' }] }}>
                  <Icon name="back" size={16} stroke={color.deepSage} width={2.4} />
                </View>
              </Pressable>
              <Txt v="small">This is the shirt's reading of your posture, not your body itself. It folds away in {Math.max(0, Math.ceil((check.until - now) / 1000))}s.</Txt>
              <Button kind="text" label="Done" onPress={() => setCheck({ phase: 'closed' })} />
            </View>
          )}
        </Card>

        {misreads >= 2 && (
          <Card emphasis style={{ gap: 10 }}>
            <Txt v="label">The shirt may be reading you wrong</Txt>
            <Txt v="note">
              You've said “That's not me” {misreads} times since your last calibration. A quick recalibration gives it a fresh picture of your upright and your slouch.
            </Txt>
            <Button
              label="Quick recalibrate · 30 sec"
              onPress={() => {
                app.set((s) => ({ ...s, mode: 'quick' }));
                router.push('/ready');
              }}
            />
          </Card>
        )}
        {misreads < 2 && feltFineToday >= 2 && state.prefs.sensitivity !== 'gentle' && (
          <Card emphasis style={{ gap: 10 }}>
            <Txt v="label">Nudging too early?</Txt>
            <Txt v="note">You've said you felt fine after {feltFineToday} nudges today. Gentle sensitivity only nudges for a clear, deep slouch.</Txt>
            <Button
              kind="secondary"
              label="Switch to Gentle"
              onPress={() => {
                updatePrefs({ sensitivity: 'gentle' });
                setToast({ kind: 'info', text: 'Switched to Gentle. You can change it in preferences.', key: Date.now() });
              }}
            />
          </Card>
        )}

        <Card style={{ gap: 12, paddingVertical: 14 }}>
          <Label>Sensors</Label>
          <View style={{ flexDirection: 'row' }}>
            {all.map((s) => (
              <SensorMini key={s.id} s={s} />
            ))}
          </View>
          {low.length > 0 && <Txt v="small">Sensor {low.map((s) => s.id).join(', ')} is low. Charge it tonight.</Txt>}
        </Card>

        <View style={{ gap: 6, marginTop: 'auto' }}>
          <Button
            kind="secondary"
            label="Quick recalibrate · 30 sec"
            onPress={() => {
              app.set((s) => ({ ...s, mode: 'quick' }));
              router.push('/ready');
            }}
          />
          <Button
            kind="text"
            label="Run the full setup again"
            onPress={() => {
              app.set((s) => ({ ...s, setupComplete: false, mode: 'full' }));
              mock.reset();
              router.replace('/');
            }}
          />
        </View>
      </Screen>
      {toast && (
        <ToastView
          toast={toast}
          onClose={() => setToast(null)}
          onOpen={() => {
            setToast(null);
            setCheck({ phase: 'reading', until: Date.now() + READING_SECONDS * 1000 });
          }}
          onReply={reply}
        />
      )}
    </View>
  );
}

const FEELS: Feel[] = ['easy', 'okay', 'stiff', 'sore'];

/** One slow breath, in and out, before any data: notice the shoulders first. */
function Breathe({ onSkip }: { onSkip: () => void }) {
  const scale = useRef(new Animated.Value(0.55)).current;
  const [left, setLeft] = useState(BREATHE_MS / 1000);
  useEffect(() => {
    const half = BREATHE_MS / 2;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(scale, { toValue: 0.55, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]).start();
    const start = Date.now();
    const t = setInterval(() => setLeft(Math.max(1, Math.ceil((BREATHE_MS - (Date.now() - start)) / 1000))), 200);
    return () => clearInterval(t);
  }, [scale]);
  const inhaling = left > BREATHE_MS / 2000;
  return (
    <View testID="breathe" style={{ alignItems: 'center', gap: 12, paddingVertical: 6 }}>
      <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: color.sage, transform: [{ scale }] }} />
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: color.deepTide, alignItems: 'center', justifyContent: 'center' }}>
          <Txt accessibilityLabel={`${left} seconds`} style={{ fontFamily: font.heading800, fontSize: 28, color: color.white }}>
            {left}
          </Txt>
        </View>
      </View>
      <Txt accessibilityLiveRegion="polite" style={{ fontFamily: font.heading800, fontSize: 22, lineHeight: 27, color: color.deepTide }}>
        {inhaling ? 'Breathe in…' : 'Breathe out…'}
      </Txt>
      <Txt v="body" style={{ textAlign: 'center' }}>
        Notice your shoulders and upper back. How do they feel right now?
      </Txt>
      <Button kind="text" label="Skip to the reading" onPress={onSkip} />
    </View>
  );
}

/** A felt-sense check-in, first on Home. It sits beside the data; neither one is the final word. */
function FeelCard({ feel, note }: { feel?: Feel; note: (f: Feel) => string }) {
  const [editing, setEditing] = useState(false);
  const asking = !feel || editing;
  return (
    <View testID="feel-card" style={{ backgroundColor: color.deepTide, borderRadius: radius.panel, padding: 20, gap: 16 }}>
      <View style={{ gap: 4 }}>
        <Txt v="overline" style={{ color: color.sage }}>
          Check in with yourself
        </Txt>
        <Txt accessibilityRole="header" style={{ fontFamily: font.heading800, fontSize: 28, lineHeight: 33, color: color.white }}>
          How's your back today?
        </Txt>
      </View>
      {asking ? (
        <>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {FEELS.map((f) => {
              const on = feel === f;
              return (
                <Pressable
                  key={f}
                  testID={`feel-${f}`}
                  accessibilityRole="radio"
                  accessibilityLabel={FEEL_LABEL[f]}
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    setFeeling(f);
                    setEditing(false);
                  }}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
                    flexBasis: '46%',
                    flexGrow: 1,
                    minHeight: 104,
                    borderRadius: radius.card,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    backgroundColor: on ? color.linen : hovered ? color.sageMist : color.sage,
                    borderWidth: on ? 3 : 0,
                    borderColor: color.sage,
                  })}
                >
                  <FeelGlyph feel={f} ink={color.deepTide} size={48} />
                  <Txt style={{ fontFamily: font.heading800, fontSize: 18, color: color.deepTide }}>{FEEL_LABEL[f]}</Txt>
                </Pressable>
              );
            })}
          </View>
          <Txt v="note" style={{ color: color.sageMist }}>
            Best answered in the evening. Your answer sits next to the shirt's reading in your week.
          </Txt>
        </>
      ) : (
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <View style={{ width: 84, height: 84, borderRadius: radius.card, backgroundColor: color.sage, alignItems: 'center', justifyContent: 'center' }}>
            <FeelGlyph feel={feel} ink={color.deepTide} size={60} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt testID="feel-answer" style={{ fontFamily: font.heading800, fontSize: 22, lineHeight: 27, color: color.white }}>
              You said {FEEL_LABEL[feel]}.
            </Txt>
            <Txt v="note" style={{ color: color.sageMist }}>
              {note(feel)}
            </Txt>
            <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
              <Txt v="labelSm" style={{ color: color.sage, textDecorationLine: 'underline' }}>
                Change
              </Txt>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

function ToastView({ toast, onClose, onOpen, onReply }: { toast: Toast; onClose: () => void; onOpen: () => void; onReply: (r: 'feltFine' | 'notMe') => void }) {
  const y = useRef(new Animated.Value(-120)).current;
  useEffect(() => {
    y.setValue(-120);
    Animated.spring(y, { toValue: 0, useNativeDriver: false, friction: 7 }).start();
  }, [toast.key, y]);
  const notification = toast.kind === 'notification';
  const ink = notification ? color.deepTide : color.white;
  return (
    <Animated.View
      accessibilityRole="alert"
      testID={toast.nudge ? 'nudge' : 'toast'}
      style={{
        position: 'absolute',
        top: 44,
        left: 12,
        right: 12,
        transform: [{ translateY: y }],
        zIndex: 30,
        backgroundColor: notification ? color.linen : color.deepTide,
        borderRadius: 20,
        padding: 14,
        gap: 12,
        shadowColor: color.deepTide,
        shadowOpacity: 0.2,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      }}
    >
      <Pressable
        onPress={toast.nudge ? onOpen : onClose}
        accessibilityLabel={toast.nudge ? `${toast.text} Open to see the shirt's reading` : `${toast.text} Dismiss`}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}
      >
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: color.sage, alignItems: 'center', justifyContent: 'center' }}>
          {notification ? <Mark height={20} gap={color.sage} /> : <Icon name={toast.kind === 'info' ? 'check' : 'vibrate'} size={20} stroke={color.deepTide} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="small" style={{ fontFamily: font.body600, color: notification ? color.slate : color.sageMist }}>
            {notification ? 'POISE · now' : toast.kind === 'info' ? 'Poise' : 'A gentle buzz on your upper back'}
          </Txt>
          <Txt v="labelSm" style={{ color: ink }}>
            {toast.text}
          </Txt>
          {toast.nudge && (
            <Txt v="small" style={{ color: notification ? color.slate : color.sageMist }}>
              Tap to see what the shirt read
            </Txt>
          )}
        </View>
      </Pressable>
      {toast.nudge && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(
            [
              ['feltFine', 'Felt fine'],
              ['notMe', "That's not me"],
            ] as const
          ).map(([r, label]) => (
            <Pressable
              key={r}
              testID={`reply-${r}`}
              accessibilityRole="button"
              onPress={() => onReply(r)}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
                flex: 1,
                minHeight: 44,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1.5,
                borderColor: notification ? color.deepTide : color.sageMist,
                backgroundColor: hovered ? (notification ? color.sageMist : 'rgba(228,235,223,0.15)') : 'transparent',
              })}
            >
              <Txt v="labelSm" style={{ color: ink }}>
                {label}
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
    </Animated.View>
  );
}
