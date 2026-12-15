import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button } from './Button';
import { Txt } from './Txt';

/**
 * After a capture the wearer is ~6 ft away, so the flow moves on by itself.
 * Redo / Next stay available for anyone at the phone.
 */
export function CaptureFooter({ done, onNext, onRedo, nextLabel = 'Next', seconds = 5 }: { done: boolean; onNext: () => void; onRedo: () => void; nextLabel?: string; seconds?: number }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!done) {
      setLeft(null);
      return;
    }
    setLeft(seconds);
    const t = setInterval(() => setLeft((l) => (l == null ? null : l - 1)), 1000);
    return () => clearInterval(t);
  }, [done, seconds]);
  useEffect(() => {
    if (left === 0) onNext();
  }, [left, onNext]);
  return (
    <View style={{ gap: 10 }}>
      {done && left != null && left > 0 && (
        <Txt v="meta" style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
          Moving on in {left}…
        </Txt>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button kind="secondary" label="Redo" style={{ flex: 1 }} disabled={!done} onPress={() => { setLeft(null); onRedo(); }} />
        <Button label={nextLabel} style={{ flex: 1 }} disabled={!done} onPress={() => { setLeft(null); onNext(); }} />
      </View>
    </View>
  );
}
