import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Toggle } from '../components/Bits';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { DEFAULT_SCENARIO, scenario, type DemoScenario } from '../sensors/mock/scenario';
import { SENSOR_IDS, type SensorId } from '../sensors/types';
import { app, clearJournal, resetApp } from '../state/app';
import { useStore } from '../state/emitter';
import { mock } from '../state/services';
import { hush } from '../state/voice';
import { color, font } from '../theme/tokens';

const STEPS: { label: string; path: string; prep?: 'reset' | 'connect' | 'ready' }[] = [
  { label: 'Welcome', path: '/', prep: 'reset' },
  { label: '2 Pair', path: '/pair', prep: 'reset' },
  { label: '3 Shirt', path: '/shirt', prep: 'connect' },
  { label: '4 Placement', path: '/placement', prep: 'ready' },
  { label: '5 Get ready', path: '/ready', prep: 'ready' },
  { label: '6 Standing', path: '/standing', prep: 'ready' },
  { label: '7 Sitting', path: '/sitting', prep: 'ready' },
  { label: '8 Slouch', path: '/slouch', prep: 'ready' },
  { label: '9 Test alert', path: '/test-alert', prep: 'ready' },
  { label: '10 Preferences', path: '/preferences', prep: 'ready' },
  { label: 'Home', path: '/home', prep: 'ready' },
  { label: 'Your week', path: '/history', prep: 'ready' },
  { label: 'Detailed data', path: '/data', prep: 'ready' },
];

function Chip({ label, on, onPress, id }: { label: string; on: boolean; onPress: () => void; id?: string }) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
        paddingVertical: 7,
        paddingHorizontal: 11,
        borderRadius: 999,
        backgroundColor: on ? color.deepTide : hovered ? color.sand : color.sageMist,
        minHeight: 32,
        justifyContent: 'center',
        alignSelf: 'flex-start',
      })}
    >
      <Txt v="small" style={{ fontFamily: font.body600, color: on ? color.white : color.deepTide }}>
        {label}
      </Txt>
    </Pressable>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8, paddingVertical: 14, borderTopWidth: 1, borderTopColor: color.sand }}>
      <Txt v="labelSm">{title}</Txt>
      {hint && <Txt v="small">{hint}</Txt>}
      {children}
    </View>
  );
}

const Row = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{children}</View>;

function SensorPick({ k, value, tag = k }: { k: keyof DemoScenario; value: SensorId | null; tag?: string }) {
  return (
    <Row>
      <Chip id={`dbg-${tag}-none`} label="None" on={value == null} onPress={() => scenario.set((s) => ({ ...s, [k]: null }))} />
      {SENSOR_IDS.map((id) => (
        <Chip key={id} id={`dbg-${tag}-${id}`} label={String(id)} on={value === id} onPress={() => scenario.set((s) => ({ ...s, [k]: id }))} />
      ))}
    </Row>
  );
}

function Choice<K extends 'standingFault' | 'sittingFault' | 'slouchFault'>({ k, options }: { k: K; options: [DemoScenario[K], string][] }) {
  const sc = useStore(scenario);
  return (
    <Row>
      {options.map(([v, label]) => (
        <Chip key={String(v)} id={`dbg-${k}-${v}`} label={label} on={sc[k] === v} onPress={() => scenario.set((s) => ({ ...s, [k]: v }))} />
      ))}
    </Row>
  );
}

function prep(kind?: 'reset' | 'connect' | 'ready') {
  if (kind === 'reset') mock.reset();
  if (kind === 'connect') mock.connectAll();
  if (kind === 'ready') mock.ensureReady();
}

/** Demo-only controls for the simulated sensors and wearer. Not part of the app design. */
export function DebugPanel({ onClose }: { onClose?: () => void }) {
  const sc = useStore(scenario);
  const st = useStore(app);
  const path = usePathname();
  const pose = useStore(mock.user.pose);
  const go = (p: (typeof STEPS)[number]) => {
    hush();
    prep(p.prep);
    if (p.path === '/home' || p.path === '/history' || p.path === '/data') app.set((s) => ({ ...s, setupComplete: true, mode: 'full' }));
    else if (p.path === '/') app.set((s) => ({ ...s, setupComplete: false, mode: 'full' }));
    else app.set((s) => ({ ...s, mode: 'full' }));
    router.replace(p.path as never);
    onClose?.();
  };
  const body = (
    <View style={{ padding: 20, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 10 }}>
        <Icon name="bolt" size={18} />
        <Txt v="h2" style={{ fontSize: 19, flex: 1 }}>
          Demo controls
        </Txt>
        {onClose && (
          <Pressable accessibilityRole="button" accessibilityLabel="Close demo controls" onPress={onClose} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" stroke={color.deepTide} />
          </Pressable>
        )}
      </View>
      <Txt v="small" style={{ paddingBottom: 10 }}>
        The sensors and the wearer are simulated. By default the demo plays the story from the designs: sensor 3 low, sensor 5 late onto the body, sensor 4 upside down.
      </Txt>

      <Section title="Jump to a screen">
        <Row>
          {STEPS.map((s) => (
            <Chip key={s.path} id={`dbg-go-${s.path}`} label={s.label} on={path === s.path} onPress={() => go(s)} />
          ))}
        </Row>
      </Section>

      <Section title="Pairing (step 2)" hint="A sensor that never shows up opens the troubleshooting path.">
        <Txt v="small">Never found</Txt>
        <SensorPick k="neverFound" value={sc.neverFound} />
        <Txt v="small">Low battery</Txt>
        <SensorPick k="lowBattery" value={sc.lowBattery} />
      </Section>

      <Section title="Shirt (step 3)">
        <Txt v="small">Slow to be detected</Txt>
        <SensorPick k="lateOnBody" value={sc.lateOnBody} />
        <Txt v="small">Never detected on the body</Txt>
        <SensorPick k="neverOnBody" value={sc.neverOnBody} />
      </Section>

      <Section title="Placement (step 4)" hint="Upside-down pods. “Check again” counts as the wearer flipping them.">
        <Row>
          {SENSOR_IDS.map((id) => (
            <Chip
              key={id}
              label={String(id)}
              on={sc.upsideDown.includes(id)}
              onPress={() => scenario.set((s) => ({ ...s, upsideDown: s.upsideDown.includes(id) ? s.upsideDown.filter((x) => x !== id) : [...s.upsideDown, id] }))}
            />
          ))}
        </Row>
      </Section>

      <Section title="Calibration checks (steps 6–8)" hint="Applies to the next capture. After the fix is spoken, the wearer corrects and it retries.">
        <Txt v="small">Standing at the wall</Txt>
        <Choice k="standingFault" options={[['none', 'Good'], ['upperBackOff', 'Upper back off wall'], ['shouldersUneven', 'Shoulders uneven'], ['leaningBack', 'Leaning back']]} />
        <Txt v="small">Sitting</Txt>
        <Choice k="sittingFault" options={[['none', 'Good'], ['rounded', 'More rounded'], ['stiff', 'Stiff, overcorrected']]} />
        <Txt v="small">Slouch</Txt>
        <Choice k="slouchFault" options={[['none', 'Good'], ['tooSmall', 'Too small'], ['tooBig', 'Too big']]} />
        <View style={{ paddingTop: 4 }}>
          <Chip id="dbg-move" label="Move now (restarts a countdown)" on={false} onPress={() => mock.user.moveNow()} />
        </View>
      </Section>

      <Section title="Wearer posture" hint="Use on Home: Slouch triggers a nudge after the delay.">
        <Row>
          {(['sitting', 'slouch', 'wall', 'idle'] as const).map((p) => (
            <Chip key={p} id={`dbg-pose-${p}`} label={p === 'wall' ? 'Standing' : p === 'idle' ? 'Relaxed' : p[0].toUpperCase() + p.slice(1)} on={pose === p} onPress={() => mock.user.setPose(p)} />
          ))}
        </Row>
        <ToggleRow label="Fast alerts (delay ÷ 10)" value={sc.fastAlerts} onChange={(v) => scenario.set((s) => ({ ...s, fastAlerts: v }))} />
        <ToggleRow label="Ignore quiet hours" value={sc.ignoreQuietHours} onChange={(v) => scenario.set((s) => ({ ...s, ignoreQuietHours: v }))} />
        <ToggleRow label="Voice guidance" value={st.voiceOn} onChange={(v) => app.set((s) => ({ ...s, voiceOn: v }))} />
      </Section>

      <Section title="Reading quality (Home)" hint="An unsure reading greys the live bar and never nudges.">
        <ToggleRow label="Shirt has ridden up" value={sc.shirtShifted} onChange={(v) => scenario.set((s) => ({ ...s, shirtShifted: v }))} />
        <Txt v="small">Pod off the body</Txt>
        <SensorPick k="neverOnBody" tag="podOff" value={sc.neverOnBody} />
        <View style={{ paddingTop: 4 }}>
          <Chip id="dbg-clear-journal" label="Clear nudge replies and check-ins" on={false} onPress={clearJournal} />
        </View>
      </Section>

      <Section title="Start over">
        <Chip
          label="Reset demo"
          on={false}
          onPress={() => {
            hush();
            scenario.set({ ...DEFAULT_SCENARIO });
            resetApp();
            mock.reset();
            router.replace('/');
            onClose?.();
          }}
        />
      </Section>
    </View>
  );
  return onClose ? <ScrollView>{body}</ScrollView> : body;
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 2 }}>
      <Txt v="small" style={{ color: color.deepTide }}>
        {label}
      </Txt>
      <Toggle value={value} onChange={onChange} label={label} />
    </View>
  );
}
