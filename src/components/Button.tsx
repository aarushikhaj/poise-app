import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { color, radius } from '../theme/tokens';
import { Txt } from './Txt';

type Kind = 'primary' | 'secondary' | 'text';

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  style,
  accessibilityHint,
  testID,
}: {
  label: string;
  onPress?: () => void;
  kind?: Kind;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        kind === 'primary' && {
          backgroundColor: disabled ? color.sandSoft : color.deepTide,
          borderRadius: radius.button,
          paddingVertical: 16,
          paddingHorizontal: 16,
        },
        kind === 'secondary' && {
          backgroundColor: color.beige,
          borderWidth: 2,
          borderColor: disabled ? color.sandSoft : color.deepTide,
          borderRadius: radius.button,
          paddingVertical: 14,
          paddingHorizontal: 14,
        },
        kind === 'text' && { paddingVertical: 8, alignSelf: 'center' },
        { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
        (pressed || hovered) && !disabled && { opacity: kind === 'text' ? 0.7 : 0.9 },
        style,
      ]}
    >
      <Txt
        v={kind === 'text' ? 'labelSm' : 'button'}
        style={{
          color:
            kind === 'primary' ? (disabled ? color.slate : color.white) : kind === 'secondary' ? (disabled ? color.slate : color.deepTide) : color.deepSage,
          textAlign: 'center',
        }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}
