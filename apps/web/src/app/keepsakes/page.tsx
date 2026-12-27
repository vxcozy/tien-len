'use client';

import { useCollection } from '../../stores/collection-store';
import { KeepsakeAlbum } from '../../components/collection/keepsake-album';

export default function KeepsakesPage() {
  const { profile, saved } = useCollection();
  return <KeepsakeAlbum cards={profile.keepsakes} loaded={!!profile.date} saved={saved} />;
}
