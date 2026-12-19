import { router } from 'expo-router';

/** Back to wherever the page was opened from, or to Profile if it was opened by a link. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/profile');
}
