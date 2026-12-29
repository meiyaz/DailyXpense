import { cssInterop } from 'nativewind';
import Animated from 'react-native-reanimated';

// In the browser, animated views ignore Tailwind classes unless they are registered
cssInterop(Animated.View, { className: 'style' });
cssInterop(Animated.Text, { className: 'style' });
