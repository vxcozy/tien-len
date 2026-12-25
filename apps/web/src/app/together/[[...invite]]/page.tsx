import type { Metadata } from 'next';
import { JoinRoomSchema } from '@tienlen/shared';
import { TableEntry } from '@/components/gift/table-entry';

export const metadata: Metadata = {
  title: 'Table for Two',
  description: 'Meet me at Moonlit Harbor for a hand of Tiến Lên.',
  robots: { index: false, follow: false },
};

export default async function TogetherPage({ params }: { params: Promise<{ invite?: string[] }> }) {
  const { invite } = await params;
  if (!invite) return <TableEntry />;
  const code = invite.length === 1 ? invite[0].toUpperCase() : '';
  if (!JoinRoomSchema.safeParse({ code }).success) return <TableEntry invalid />;
  return <TableEntry key={code} code={code} />;
}
