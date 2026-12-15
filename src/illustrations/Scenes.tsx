import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { SensorId, SensorStatus } from '../sensors/types';
import { color } from '../theme/tokens';
import { Txt } from '../components/Txt';

/** Welcome hero: back of the shirt with five sensors along shoulders and spine. */
export function WelcomeShirt() {
  return (
    <Svg width={230} height={206} viewBox="0 0 200 180" accessibilityLabel="Back of a Poise shirt with five sensors along the shoulders and spine">
      <Path d="M62 12 L30 24 L6 62 L36 78 L46 60 L46 172 L154 172 L154 60 L164 78 L194 62 L170 24 L138 12 Q100 30 62 12 Z" fill={color.cloud} stroke={color.deepTide} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M100 40 V160" stroke={color.poiseBlue} strokeWidth={2} strokeDasharray="3 5" />
      <G fill={color.poiseBlue} opacity={0.55}>
        {[[70, 48], [130, 48], [100, 62], [100, 106], [100, 146]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={13} />)}
      </G>
      <G fill={color.deepTide}>
        {[[70, 48], [130, 48], [100, 62], [100, 106], [100, 146]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={6.5} />)}
      </G>
    </Svg>
  );
}

const BACK_POS: Record<Exclude<SensorId, 6>, [number, number]> = { 1: [70, 104], 2: [34, 86], 3: [106, 86], 4: [70, 164], 5: [70, 226] };

function Node({ x, y, n, detected, buzzing }: { x: number; y: number; n: number; detected: boolean; buzzing?: boolean }) {
  return detected ? (
    <G>
      <Circle cx={x} cy={y} r={buzzing ? 22 : 18} fill={buzzing ? color.white : color.cloud} opacity={buzzing ? 0.9 : 0.6} />
      <Circle cx={x} cy={y} r={12} fill={color.deepTide} />
      <SvgText x={x} y={y + 4} textAnchor="middle" fontFamily="Manrope_800ExtraBold" fontWeight="800" fontSize={12} fill={color.white}>
        {n}
      </SvgText>
    </G>
  ) : (
    <G>
      <Circle cx={x} cy={y} r={20} fill="none" stroke={color.deepTide} strokeWidth={1.5} strokeDasharray="3 4" />
      <Circle cx={x} cy={y} r={12} fill={color.cloud} stroke={color.deepTide} strokeWidth={2} />
      <SvgText x={x} y={y + 4} textAnchor="middle" fontFamily="Manrope_800ExtraBold" fontWeight="800" fontSize={12} fill={color.deepTide}>
        {n}
      </SvgText>
    </G>
  );
}

const BODY = 'M70 62 C40 62 18 72 14 96 L10 250 Q10 262 22 262 L118 262 Q130 262 130 250 L126 96 C122 72 100 62 70 62 Z';

/** Front + back silhouettes with sensors plotted, detected or waiting. */
export function BodyMap({ sensors, buzzing }: { sensors: SensorStatus[]; buzzing?: SensorId | null }) {
  const on = (id: SensorId) => !!sensors.find((s) => s.id === id)?.worn;
  const waiting = sensors.filter((s) => !s.worn).map((s) => s.id);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Svg width={140} height={270} viewBox="0 0 140 270" accessibilityLabel={`Front view: chest sensor 6 ${on(6) ? 'detected' : 'waiting'}`}>
          <Circle cx={70} cy={30} r={24} fill={color.poiseBlue} />
          <Path d={BODY} fill={color.poiseBlue} />
          <Node x={70} y={118} n={6} detected={on(6)} buzzing={buzzing === 6} />
        </Svg>
        <Overline>FRONT</Overline>
      </View>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Svg
          width={140}
          height={270}
          viewBox="0 0 140 270"
          accessibilityLabel={`Back view: ${waiting.filter((id) => id !== 6).length ? `waiting for sensor ${waiting.filter((id) => id !== 6).join(', ')}` : 'all five back sensors detected'}`}
        >
          <Circle cx={70} cy={30} r={24} fill={color.poiseBlue} />
          <Path d={BODY} fill={color.poiseBlue} />
          <Path d="M70 90 V236" stroke={color.cloud} strokeWidth={2} strokeDasharray="3 5" />
          {([2, 3, 1, 4, 5] as const).map((id) => (
            <Node key={id} x={BACK_POS[id][0]} y={BACK_POS[id][1]} n={id} detected={on(id)} buzzing={buzzing === id} />
          ))}
        </Svg>
        <Overline>BACK</Overline>
      </View>
    </View>
  );
}

function Overline({ children }: { children: string }) {
  return <Txt v="overline">{children}</Txt>;
}

/** Step 5: phone propped about 6 ft from a person against a wall. */
export function GetReadyScene() {
  return (
    <Svg width={300} height={170} viewBox="0 0 300 170" accessibilityLabel="A phone propped up at eye level across the room from a person standing tall against a wall">
      <Rect x={252} y={14} width={10} height={156} rx={2} fill={color.mist} />
      <Circle cx={226} cy={40} r={15} fill={color.deepTide} />
      <Path d="M210 62 Q226 56 242 62 L244 132 L236 132 L234 170 L218 170 L216 132 L208 132 Z" fill={color.deepTide} />
      <G fill={color.cloud}>
        <Circle cx={243} cy={70} r={5} />
        <Circle cx={243} cy={104} r={5} />
        <Circle cx={243} cy={128} r={5} />
      </G>
      <Path d="M86 40 H200" stroke={color.deepTide} strokeWidth={2} strokeDasharray="4 6" strokeLinecap="round" />
      <SvgText x={143} y={32} textAnchor="middle" fontFamily="Inter_600SemiBold" fontWeight="600" fontSize={12} fill={color.deepTide}>
        ~6 ft
      </SvgText>
      <Rect x={50} y={16} width={32} height={54} rx={7} fill={color.cloud} stroke={color.deepTide} strokeWidth={2.5} />
      <Circle cx={66} cy={62} r={2.5} fill={color.deepTide} />
      <Path d="M66 70 V150 M66 104 L44 150 M66 104 L88 150" stroke={color.deepTide} strokeWidth={3} strokeLinecap="round" fill="none" />
      <G fill="none" stroke={color.deepTide} strokeWidth={2} strokeLinecap="round">
        <Path d="M92 24 Q98 18 92 12" />
        <Path d="M98 28 Q108 18 98 8" />
      </G>
    </Svg>
  );
}

/**
 * Side view at a desk. 'upright' draws the sitting baseline; 'slouch' draws a slouch with
 * the upright posture as a pale ghost, so the range is visible.
 */
export function SeatedScene({ pose, width = 300, height = 170 }: { pose: 'upright' | 'slouch'; width?: number; height?: number }) {
  const upright = { torso: 'M168 120 L162 62', head: [160, 40] as const, arm: 'M163 70 L146 98 L112 98' };
  const slouch = { torso: 'M168 120 Q170 84 140 64', head: [128, 50] as const, arm: 'M142 70 L128 96 L104 98' };
  const p = pose === 'upright' ? upright : slouch;
  const sensorsOn = pose === 'upright' ? [[170, 70], [172, 92], [173, 112]] : [[154, 66], [165, 86], [171, 108]];
  return (
    <Svg width={width} height={height} viewBox="0 0 300 170" accessibilityLabel={pose === 'upright' ? 'A person sitting tall at a desk' : 'A person slouching at a desk, with their upright posture shown faintly behind'}>
      {/* desk */}
      <Rect x={34} y={96} width={92} height={8} rx={3} fill={color.cloud} />
      <Rect x={44} y={104} width={6} height={64} fill={color.cloud} />
      <Rect x={74} y={74} width={34} height={22} rx={3} fill={color.mist} />
      {/* chair */}
      <Path d="M190 64 L184 126 L150 126" stroke={color.mist} strokeWidth={6} strokeLinecap="round" fill="none" />
      <Path d="M176 126 L176 166 M160 166 L192 166" stroke={color.mist} strokeWidth={5} strokeLinecap="round" fill="none" />
      {pose === 'slouch' && (
        <G opacity={0.45}>
          <Path d={upright.torso} stroke={color.cloud} strokeWidth={26} strokeLinecap="round" fill="none" />
          <Circle cx={upright.head[0]} cy={upright.head[1]} r={14} fill={color.cloud} />
        </G>
      )}
      {/* legs */}
      <Path d="M166 122 L122 124 L120 166" stroke={color.deepTide} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* torso, head, arm */}
      <Path d={p.torso} stroke={color.deepTide} strokeWidth={26} strokeLinecap="round" fill="none" />
      <Circle cx={p.head[0]} cy={p.head[1]} r={14} fill={color.deepTide} />
      <Path d={p.arm} stroke={color.deepTide} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {sensorsOn.map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x + 6} cy={y} r={4.5} fill={color.cloud} />
      ))}
      {pose === 'slouch' && (
        <G>
          <Path d="M163 34 Q150 28 136 36" stroke={color.deepTide} strokeWidth={2} strokeDasharray="3 4" fill="none" strokeLinecap="round" />
          <Path d="M138 31 l-3 5 6 1" stroke={color.deepTide} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      )}
    </Svg>
  );
}

/** Step 9: sensor 1 buzzing. Rings pulse while active. */
export function BuzzRings({ active, size = 230 }: { active: boolean; size?: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);
  const ring = (delay: number, base: number) => ({
    position: 'absolute' as const,
    width: base,
    height: base,
    borderRadius: base / 2,
    borderWidth: 3,
    borderColor: active ? color.steadyBlue : color.lineSoft,
    borderStyle: active ? ('solid' as const) : ('dashed' as const),
    opacity: active ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9 - delay, 0.15] }) : 1,
    transform: [{ scale: active ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) : 1 }],
  });
  return (
    <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={ring(0.3, size)} />
      <Animated.View style={ring(0, size * 0.73)} />
      <View
        style={{
          width: size * 0.46,
          height: size * 0.46,
          borderRadius: size * 0.23,
          backgroundColor: active ? color.deepTide : color.poiseBlue,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Svg width={60} height={60} viewBox="0 0 24 24">
          <Rect x={8} y={4} width={8} height={16} rx={2} fill="none" stroke={active ? color.white : color.deepTide} strokeWidth={2} />
          {active && <Line x1={4} y1={8} x2={4} y2={16} stroke={color.white} strokeWidth={2} strokeLinecap="round" />}
          {active && <Line x1={20} y1={8} x2={20} y2={16} stroke={color.white} strokeWidth={2} strokeLinecap="round" />}
        </Svg>
      </View>
    </View>
  );
}
