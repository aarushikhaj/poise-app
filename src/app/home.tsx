import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Card, Pill } from '../components/Bits';
import { Button } from '../components/Button';
import { Label } from '../components/Controls';
import { DayStrip, DayStripKey } from '../components/DayStrip';
import { RangeBar } from '../components/FarView';
import { Icon } from '../components/Icon';
import { Mark } from '../components/Logo';
import { Screen } from '../components/Screen';
import { SensorMini } from '../components/Sensors';
import { Txt } from '../components/Txt';
import { alertModel, fmtHour, inQuietHours } from '../calibration/alerts';
import { postureScore } from '../calibration/checks';
import { readingQuality } from '../calibration/quality';
import { FEEL_LABEL, compareToUsual, feelNote, fmtDuration, heaviestWindow, measuredMin, sampleWeek } from '../history/week';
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

/** How long a check-in shows the live reading before it folds away again. */
const READING_SECONDS = 20;
/** The pause before the reading, for the wearer to notice their own body first. */
const NOTICE_MS = 3000;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

type Toast = { kind: 'vibration' | 'notification' | 'info'; text: string; key: number; nudge?: boolean };
type Check = { phase: 'closed' } | { phase: 'notice' } | { phase: 'reading'; until: number };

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
    if (check.phase !== 'notice') return;
    const t = setTimeout(() => setCheck({ phase: 'reading', until: Date.now() + READING_SECONDS * 1000 }), NOTICE_MS);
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
          <Pressable accessibilityRole="button" accessibilityLabel="Alert preferences" onPress={() => router.push({ pathname: '/preferences', params: { from: 'home' } })} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.sageMist, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="settings" size={20} stroke={color.deepTide} />
          </Pressable>
        </View>
        <Txt v="h1" accessibilityRole="header">
          {greeting()}
        </Txt>

        {/* Today: a pattern in words, the day as a strip with gaps left as gaps. No score. */}
        <View testID="today-card" style={{ backgroundColor: color.sage, borderRadius: radius.panel, padding: 18, gap: 12 }}>
          <Txt v="overline" style={{ color: color.deepTide }}>
            Today · sample data
          </Txt>
          <View style={{ gap: 4 }}>
            <Txt v="h2" style={{ fontSize: 20, lineHeight: 25 }}>
              Most of your time past the alert point was around {win.label}.
            </Txt>
            <Txt v="labelSm" style={{ fontFamily: font.body400 }}>
              The shirt read {fmtDuration(measuredMin(today))} of your day · {nudgesToday} {nudgesToday === 1 ? 'nudge' : 'nudges'}
            </Txt>
          </View>
          <DayStrip day={today} onSage />
          <DayStripKey onSage />
          <Pressable
            testID="look-back"
            accessibilityRole="link"
            onPress={() => router.push('/history')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44 }}
          >
            <Txt v="labelSm">Look back over your week</Txt>
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Icon name="back" size={16} stroke={color.deepTide} width={2.4} />
            </View>
          </Pressable>
        </View>

        {/* The live reading is something you check, not something always on. */}
        <Card style={{ gap: 12, paddingVertical: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Txt v="label">What the shirt reads</Txt>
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
              <Button testID="check-in" kind="secondary" label="Check in" onPress={() => setCheck({ phase: 'notice' })} accessibilityHint="Shows the shirt's live reading for a short while" />
            </>
          )}

          {check.phase === 'notice' && (
            <View style={{ gap: 8 }} accessibilityLiveRegion="polite">
              <Txt v="body">Before you look: notice your shoulders and upper back. How do they feel right now?</Txt>
              <Button testID="show-reading" kind="text" label="Show the reading" onPress={() => setCheck({ phase: 'reading', until: Date.now() + READING_SECONDS * 1000 })} />
            </View>
          )}

          {check.phase === 'reading' && (
            <View style={{ gap: 10 }} testID="reading">
              <RangeBar alertFrac={(point - upright) / range} liveFrac={(score - upright) / range} rangeDeg={range} unsure={!clear} />
              {!clear && (
                <Txt v="note" testID="unsure-detail">
                  {quality.detail}
                </Txt>
              )}
              {clear && slouching && !alerted.current && !quiet && !easing && <Txt v="note">A nudge in {alertIn}s if you stay here.</Txt>}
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

        <FeelCard feel={state.journal.feelings[todayKey]} note={(f) => feelNote(compareToUsual(today, week), f).text} />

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

/** A felt-sense check-in. It sits beside the data; neither one is the final word. */
function FeelCard({ feel, note }: { feel?: Feel; note: (f: Feel) => string }) {
  const [editing, setEditing] = useState(false);
  const asking = !feel || editing;
  return (
    <Card style={{ gap: 12, paddingVertical: 14 }} testID="feel-card">
      <Txt v="label">How's your back today?</Txt>
      {asking ? (
        <>
          <Txt v="small">Usually asked in the evening. Your answer sits next to the shirt's reading in your week.</Txt>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
            {FEELS.map((f) => (
              <Pressable
                key={f}
                testID={`feel-${f}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: feel === f }}
                onPress={() => {
                  setFeeling(f);
                  setEditing(false);
                }}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
                  flex: 1,
                  minHeight: 44,
                  borderRadius: radius.button,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: feel === f ? color.deepTide : hovered ? color.sand : color.sageMist,
                })}
              >
                <Txt v="labelSm" style={{ color: feel === f ? color.white : color.deepTide }}>
                  {FEEL_LABEL[f]}
                </Txt>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <View style={{ gap: 6 }}>
          <Txt v="body" testID="feel-answer">
            You said <Txt v="label">{FEEL_LABEL[feel]}</Txt>. {note(feel)}
          </Txt>
          <Button kind="text" label="Change" onPress={() => setEditing(true)} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
    </Card>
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
