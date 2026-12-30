import { Alert, Linking } from 'react-native';
import { SUPPORT_EMAIL } from '@/config/env';

/** Email apps can refuse very long links. */
const MAX_ANSWER = 1500;

/** Opens the user's email app with the answer filled in. Nothing is sent until they press Send. */
export async function reportAnswer(answer: string) {
  const quoted = answer.length > MAX_ANSWER ? `${answer.slice(0, MAX_ANSWER)}…` : answer;
  const subject = encodeURIComponent('Lumen: report an AI answer');
  const body = encodeURIComponent(`What is wrong with this answer?\n\n\n--- Reported answer ---\n${quoted}`);
  try {
    await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
  } catch {
    Alert.alert('No email app found', `To report this answer, write to ${SUPPORT_EMAIL}.`);
  }
}
