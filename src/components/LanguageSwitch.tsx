import { View } from 'react-native';
import { LOCALE_NAMES, LOCALES } from '../lib/i18n';
import { usePrefs } from '../lib/prefs';
import { Chip } from './ui';

/** Small segmented control: English / 한국어 */
export function LanguageSwitch() {
  const { locale, setLocale } = usePrefs();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup">
      {LOCALES.map((l) => (
        <Chip key={l} label={LOCALE_NAMES[l]} active={l === locale} onPress={() => setLocale(l)} />
      ))}
    </View>
  );
}
