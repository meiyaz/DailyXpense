import { useColorScheme } from 'react-native';
import { ACCENTS } from '../lib/accent';
import { useSettings } from './SettingsContext';

// The chosen accent as a hex colour, for icons and charts that cannot use Tailwind classes
export function useAccent(): string {
    const { accentColor, theme } = useSettings();
    const system = useColorScheme();
    const dark = theme === 'dark' || (theme === 'system' && system === 'dark');
    return ACCENTS[accentColor][dark ? 'dark' : 'light'];
}
