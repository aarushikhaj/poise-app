import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Card, Pill, ProgressRing } from '../components/Bits';
import { Button } from '../components/Button';
import { Label } from '../components/Controls';
import { RangeBar } from '../components/FarView';
import { Icon } from '../components/Icon';
import { Mark } from '../components/Logo';
import { Screen } from '../components/Screen';
import { SensorMini } from '../components/Sensors';
import { Txt } from '../components/Txt';
import { alertModel, fmtHour, inQuietHours } from '../calibration/alerts';
import { postureScore } from '../calibration/checks';
import { scenario } from '../sensors/mock/scenario';
import { LOW_BATTERY } from '../sensors/types';
import { app } from '../state/app';
import { useStore } from '../state/emitter';
import { usePostureFrame, useSensors } from '../state/hooks';
import { mock, sensors } from '../state/services';
import { color, font, radius } from '../theme/tokens';
import { fmtDelay } from './preferences';

const HOURS = [72, 85, 64, 90, 81, 58, 77, 88]; // sample day, 9 AM → 4 PM

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

type Toast = { kind: 'vibration' | 'notification' | 'info'; text: string; key: number };

/** Home: today's summary, live posture against the alert point, sensors, quick recalibration. */
export default function Home() {
  const state = useStore(app);
  const sc = useStore(scenario);
  const all = useSensors();
  const frame = usePostureFrame(200);
  const { recalibrated } = useLocalSearchParams<{ recalibrated?: string }>();
  const [toast, setToast] = useState<Toast | null>(null);
  const slouchSince = useRef<number | null>(null);
  const alerted = useRef(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    mock.ensureReady();
    mock.user.setPose('sitting');
  }, []);
  useEffect(() => {
    if (recalibrated) setToast({ kind: 'info', text: 'Recalibrated. Your new posture is saved.', key: Date.now() });
  }, [recalibrated]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const { upright, range, point } = alertModel(state);
  const quiet = state.prefs.quietHours && !sc.ignoreQuietHours && inQuietHours(new Date(), state.prefs.quietStart, state.prefs.quietEnd);
  const delayMs = (state.prefs.delaySec * 1000) / (sc.fastAlerts ? 10 : 1);
  const score = frame ? postureScore(frame.tilt) : upright;
  const slouching = score > point;

  // Sustained slouching past the alert point → one alert, then wait for upright again.
  useEffect(() => {
    if (!frame) return;
    setNow(frame.t);
    if (!slouching) {
      if (score < point - range * 0.1) alerted.current = false;
      slouchSince.current = null;
      return;
    }
    if (slouchSince.current == null) slouchSince.current = frame.t;
    if (!alerted.current && !quiet && frame.t - slouchSince.current >= delayMs) {
      alerted.current = true;
      const type = state.prefs.alertType;
      if (type !== 'notification') sensors.vibrate(1, 'alert');
      setToast({ kind: type === 'vibration' ? 'vibration' : 'notification', text: 'Time for a reset. Roll your shoulders back.', key: frame.t });
    }
  }, [frame]); // eslint-disable-line react-hooks/exhaustive-deps

  const slouchFor = slouchSince.current ? Math.max(0, now - slouchSince.current) : 0;
  const alertIn = Math.max(0, Math.ceil((delayMs - slouchFor) / 1000));
  const liveStatus = quiet
    ? `Quiet hours · alerts paused until ${fmtHour(state.prefs.quietEnd)}`
    : !slouching
      ? 'Upright'
      : alerted.current
        ? 'Slouching · nudge sent'
        : `Slouching · nudge in ${alertIn}s`;
  const low = all.filter((s) => s.connected && s.battery < LOW_BATTERY);

  return (
    <View style={{ flex: 1 }}>
      <Screen gap={18}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View accessible accessibilityRole="header" accessibilityLabel="Poise" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Mark height={26} gap={color.cloud} />
            <Txt v="wordmark" style={{ fontSize: 16 }}>
              POISE
            </Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Alert preferences" onPress={() => router.push({ pathname: '/preferences', params: { from: 'home' } })} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.mist, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="settings" size={20} stroke={color.deepTide} />
          </Pressable>
        </View>
        <Txt v="h1" accessibilityRole="header">
          {greeting()}
        </Txt>

        <View style={{ backgroundColor: color.poiseBlue, borderRadius: radius.panel, padding: 18, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ width: 84, height: 84 }}>
              <ProgressRing value={0.78} size={84} stroke={9} />
              <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                <Txt style={{ fontFamily: font.heading800, fontSize: 22, color: color.deepTide }}>78%</Txt>
              </View>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="h2">Upright today</Txt>
              <Txt v="labelSm" style={{ fontFamily: font.body400 }}>
                Up 6% on yesterday. 4 nudges so far.
              </Txt>
            </View>
          </View>
          <View accessible accessibilityLabel="Upright time by hour, 9 AM to 4 PM" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 44 }}>
            {HOURS.map((v, i) => (
              <View key={i} style={{ flex: 1, height: `${Math.max(12, (v - 45) * 2.2)}%`, borderRadius: 4, backgroundColor: v >= 75 ? color.deepTide : color.mist }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt v="small" style={{ color: color.deepTide }}>9 AM</Txt>
            <Txt v="small" style={{ color: color.deepTide }}>Sample day</Txt>
            <Txt v="small" style={{ color: color.deepTide }}>4 PM</Txt>
          </View>
        </View>

        <Card style={{ gap: 12, paddingVertical: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt v="label">Right now</Txt>
            <View accessibilityLiveRegion="polite">
              <Pill label={liveStatus} tone={slouching && !quiet ? 'fix' : 'good'} />
            </View>
          </View>
          <RangeBar alertFrac={(point - upright) / range} liveFrac={(score - upright) / range} rangeDeg={range} />
          <Txt v="small">
            Nudges after {fmtDelay(state.prefs.delaySec)} past your alert point{sc.fastAlerts ? ' (sped up 10× for this demo)' : ''}.
          </Txt>
        </Card>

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
      {toast && <ToastView toast={toast} onClose={() => setToast(null)} />}
    </View>
  );
}

function ToastView({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const y = useRef(new Animated.Value(-120)).current;
  useEffect(() => {
    y.setValue(-120);
    Animated.spring(y, { toValue: 0, useNativeDriver: false, friction: 7 }).start();
  }, [toast.key, y]);
  const notification = toast.kind === 'notification';
  return (
    <Animated.View
      accessibilityRole="alert"
      style={{ position: 'absolute', top: 44, left: 12, right: 12, transform: [{ translateY: y }], zIndex: 30 }}
    >
      <Pressable
        onPress={onClose}
        accessibilityLabel={`${toast.text} Dismiss`}
        style={{
          backgroundColor: notification ? color.white : color.deepTide,
          borderRadius: 20,
          padding: 14,
          flexDirection: 'row',
          gap: 12,
          alignItems: 'center',
          shadowColor: color.deepTide,
          shadowOpacity: 0.2,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: notification ? color.poiseBlue : color.steadyBlue, alignItems: 'center', justifyContent: 'center' }}>
          {notification ? <Mark height={20} gap={color.poiseBlue} /> : <Icon name={toast.kind === 'info' ? 'check' : 'vibrate'} size={20} stroke={color.white} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="small" style={{ fontFamily: font.body600, color: notification ? color.slate : color.mist }}>
            {notification ? 'POISE · now' : toast.kind === 'info' ? 'Poise' : 'Buzzed your upper back'}
          </Txt>
          <Txt v="labelSm" style={{ color: notification ? color.deepTide : color.white }}>
            {toast.text}
          </Txt>
        </View>
      </Pressable>
    </Animated.View>
  );
}
