'use client';

import { useRouter } from 'next/navigation';
import { CollectionScreen } from '../../components/collection/collection-screen';
import { collection, useCollection } from '../../stores/collection-store';

export default function CollectionPage() {
  const router = useRouter();
  const { profile, saved } = useCollection();
  return <CollectionScreen profile={profile} saved={saved} onEquip={collection.equip}
    onBack={() => router.replace('/')} />;
}
