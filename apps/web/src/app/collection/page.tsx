'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { CollectionScreen } from '../../components/collection/collection-screen';
import { collection, useCollection } from '../../stores/collection-store';

export default function CollectionPage({ searchParams }: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const { category } = use(searchParams);
  const router = useRouter();
  const { profile, saved } = useCollection();
  const initialCategory = category === 'back' || category === 'portrait' ? category : 'theme';
  return <CollectionScreen key={initialCategory} initialCategory={initialCategory}
    profile={profile} saved={saved} onEquip={collection.equip}
    onBack={() => router.replace('/')} />;
}
