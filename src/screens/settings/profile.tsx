import { useState } from 'react';

import { BodyFields, checkBodyValues, type BodyValues } from '@/components/body-fields';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { setUnit, updateProfile } from '@/db/helpers';
import { useApp } from '@/state/app-state';
import { goBack } from '@/utils/navigation';

export function ProfilePanel() {
  const { profile, equipment, run, showMessage } = useApp();
  const { name, startDate, heightCm, weightKg } = profile;
  const [values, setValues] = useState<BodyValues>({ name, startDate, heightCm, weightKg });

  async function save() {
    const problem = checkBodyValues(values);
    if (problem) {
      showMessage(problem);
      return;
    }
    const isSaved = await run(async (db) => {
      await updateProfile(db, values);
      return true;
    });
    if (isSaved) {
      showMessage('Profile saved.');
      goBack();
    }
  }

  return (
    <>
      <Card>
        <BodyFields
          values={values}
          onChange={setValues}
          unit={equipment.unit}
          onUnitChange={(unit) => run((db) => setUnit(db, unit))}
        />
      </Card>
      <Button kind="primary" icon="check-circle" label="Save Profile" onPress={save} />
    </>
  );
}
