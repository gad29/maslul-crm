import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import Dashboard from '@/app/_components/Dashboard';

export default async function Page() {
  const session = await getCurrentUser();
  if (!session) redirect('/login');
  return <Dashboard user={{ id: session.userId, name: session.name, email: session.email, role: session.role }} />;
}
