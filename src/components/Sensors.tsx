import { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { LOW_BATTERY, SENSOR_INFO, type SensorStatus } from '../sensors/types';
import { color, font, radius } from '../theme/tokens';
import { CheckBadge, NumberNode, Pill } from './Bits';
import { FlipDiagram } from '../illustrations/FlipDiagram';
import { Txt } from './Txt';

/** Pairing card: found (check + battery) or searching (dashed). */
export function SensorCard({ s }: { s: SensorStatus }) {
  const found = s.connected;
  const low = found && s.battery < LOW_BATTERY;
  const label = found ? `${s.battery}%${low ? ' · low' : ''}` : 'Searching…';
  return (
    <View
      accessible
      accessibilityLabel={`Sensor ${s.id}, ${found ? `found, battery ${s.battery} percent${low ? ', low' : ''}` : 'searching'}`}
      style={{
        flex: 1,
        backgroundColor: found ? color.linen : color.beige,
        borderWidth: 1.5,
        borderStyle: found ? 'solid' : 'dashed',
        borderColor: color.sandSoft,
        borderRadius: radius.card,
        padding: 14,
        gap: 10,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 22 }}>
        <Txt v="label" style={{ color: found ? color.deepTide : color.slate }}>
          Sensor {s.id}
        </Txt>
        {found && <CheckBadge />}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 40, height: 8, borderRadius: 4, backgroundColor: color.sageMist }}>
          {found && <View style={{ height: 8, borderRadius: 4, width: `${s.battery}%`, backgroundColor: low ? color.deepTide : color.deepSage }} />}
        </View>
        <Txt v="small">{label}</Txt>
      </View>
    </View>
  );
}

/** Placement row. Tap to buzz; expands with a fix when the pod is upside down or off the body. */
export function PlacementRow({ s, onPress, buzzing, checking }: { s: SensorStatus; onPress: () => void; buzzing: boolean; checking: boolean }) {
  const problem = !s.worn ? 'off' : s.orientation === 'upsideDown' ? 'flip' : null;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!buzzing) return;
    Animated.sequence(
      [3, -3, 3, -3, 2, -2, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 50, useNativeDriver: false })),
    ).start();
  }, [buzzing, shake]);
  const status = checking ? 'Checking…' : problem ? 'Needs a fix' : 'Good';
  return (
    <Animated.View style={{ transform: [{ translateX: shake }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sensor ${s.id}, ${SENSOR_INFO[s.id].name}: ${status}`}
        accessibilityHint="Makes this sensor buzz so you can find it"
        onPress={onPress}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
          backgroundColor: color.linen,
          borderWidth: problem && !checking ? 2 : 1,
          borderColor: problem && !checking ? color.deepTide : buzzing ? color.deepSage : color.sand,
          borderRadius: radius.card,
          paddingVertical: problem && !checking ? 10 : 11,
          paddingHorizontal: problem && !checking ? 13 : 14,
          gap: 12,
          shadowColor: color.deepTide,
          shadowOpacity: 0.06,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 1 },
          opacity: pressed ? 0.85 : 1,
          ...(hovered ? { borderColor: color.deepSage } : null),
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <NumberNode n={s.id} />
          <Txt v="label" style={{ flex: 1 }}>
            {SENSOR_INFO[s.id].name}
          </Txt>
          {buzzing ? (
            <Pill label="Buzzing" tone="brand" />
          ) : (
            <Pill label={status} tone={checking ? 'quiet' : problem ? 'fix' : 'good'} />
          )}
        </View>
        {problem && !checking && (
          <View style={{ backgroundColor: color.sageMist, borderRadius: 12, padding: 12, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            {problem === 'flip' && <FlipDiagram />}
            <Txt v="note" style={{ flex: 1 }}>
              {problem === 'flip'
                ? "This one's upside down. Flip it so the arrow points up."
                : `This one isn't touching your ${SENSOR_INFO[s.id].short}. Pull the shirt snug and press the pod into its pocket.`}
            </Txt>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** Small battery readout for Home. */
export function SensorMini({ s }: { s: SensorStatus }) {
  const low = s.battery < LOW_BATTERY;
  return (
    <View accessible accessibilityLabel={`Sensor ${s.id}, ${s.connected ? `${s.battery} percent` : 'not connected'}${low ? ', low' : ''}`} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: s.connected ? color.deepTide : color.linen,
          borderWidth: s.connected ? 0 : 2,
          borderColor: color.deepTide,
          borderStyle: 'dashed',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Txt style={{ fontFamily: font.heading800, fontSize: 13, color: s.connected ? color.white : color.deepTide }}>{s.id}</Txt>
      </View>
      <Txt v="small" style={{ fontFamily: low ? font.body700 : font.body400, color: low ? color.deepTide : color.slate }}>
        {s.connected ? `${s.battery}%` : '—'}
      </Txt>
    </View>
  );
}
