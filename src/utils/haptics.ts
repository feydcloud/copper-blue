import * as Haptics from 'expo-haptics';

/** Haptics are a bonus: a phone without them, or a browser, should never show an error. */
const ignore = () => undefined;

/** A light click for steppers, toggles and tabs. */
export function tick() {
  Haptics.selectionAsync().catch(ignore);
}

/** A firmer click for finishing something, such as a set. */
export function thud() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(ignore);
}

/** For PRs and other good news. */
export function celebrate() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}

export function warn() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(ignore);
}
