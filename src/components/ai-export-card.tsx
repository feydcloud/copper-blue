import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Dropdown } from '@/components/dropdown';
import { Txt } from '@/components/text';
import { exportAIPrompt } from '@/db/helpers';
import { useApp, useQuery } from '@/state/app-state';
import { colors } from '@/theme';
import { celebrate } from '@/utils/haptics';

/** Copies a coaching prompt to the clipboard. Nothing is sent anywhere. */
export function AIExportCard({ sessions }: { sessions: number }) {
  const { showMessage } = useApp();
  const [isCopied, setIsCopied] = useState(false);
  const data = useQuery('ai-export', (db) => exportAIPrompt(db));

  async function copy(prompt: string) {
    if (!(await Clipboard.setStringAsync(prompt))) {
      showMessage('Copying didn’t work. Please try again.');
      return;
    }
    celebrate();
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  }

  return (
    <Dropdown
      title="AI Coaching Export"
      facts={['JSON + Prompt', `${sessions} ${sessions === 1 ? 'session' : 'sessions'}`]}
    >
      <Card>
        <Txt color={colors.textMuted} style={styles.quote}>
          {data ? `“${data.summary}”` : ' '}
        </Txt>
        <Button
          kind="primary"
          icon={isCopied ? 'check' : 'auto-awesome'}
          label={isCopied ? 'Copied AI Coaching Prompt' : 'Export AI Coaching Prompt'}
          disabled={!data}
          onPress={() => data && copy(data.prompt)}
        />
        <Txt variant="labelSm" color={colors.textFaint}>
          Includes height, weight and the last 28 days of workouts. Your name is left out.
        </Txt>
      </Card>
    </Dropdown>
  );
}

const styles = StyleSheet.create({ quote: { fontStyle: 'italic' } });
