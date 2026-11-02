import { getPublicPrograms } from '../../lib/programs';
import TrainingPageClient from './TrainingPageClient';

// Static page, refreshed in the background at most once a minute.
export const revalidate = 60;

export default async function TrainingAndInternshipPage() {
  const programs = await getPublicPrograms();
  return <TrainingPageClient initialPrograms={programs} />;
}
