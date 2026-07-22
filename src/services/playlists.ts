/**
 * Playlists del modo signage-loop (colección `playlists`).
 * Mismo patrón que cms.ts: onSnapshot en tiempo real + setDoc(merge).
 */
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { Playlist } from '../types/models';

export function subscribePlaylist(
  playlistId: string,
  onChange: (playlist: Playlist | null) => void,
): () => void {
  return onSnapshot(
    doc(db, 'playlists', playlistId),
    (snap) => {
      onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as Playlist) : null);
    },
    (err) => {
      console.error(`[playlists] error en snapshot de "${playlistId}":`, err);
    },
  );
}

/**
 * Playlists de un org (o todas si `orgId` es undefined — solo superadmins).
 */
export function subscribePlaylists(
  onChange: (playlists: Playlist[]) => void,
  orgId?: string,
): () => void {
  const source = orgId
    ? query(collection(db, 'playlists'), where('orgId', '==', orgId))
    : collection(db, 'playlists');
  return onSnapshot(
    source,
    (snap) => {
      const playlists = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Playlist)
        .sort((a, b) => a.name.localeCompare(b.name));
      onChange(playlists);
    },
    (err) => {
      console.error('[playlists] error listando playlists:', err);
    },
  );
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export async function createPlaylist(name: string, orgId: string): Promise<string> {
  const id = randomId();
  const playlist: Omit<Playlist, 'id'> = {
    orgId,
    name,
    profileId: orgId,
    slides: [],
    transition: 'fade',
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'playlists', id), playlist);
  return id;
}

export async function updatePlaylist(
  playlistId: string,
  patch: Partial<Omit<Playlist, 'id'>>,
): Promise<void> {
  await setDoc(
    doc(db, 'playlists', playlistId),
    { ...patch, updatedAt: new Date().toISOString() },
    { merge: true },
  );
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  await deleteDoc(doc(db, 'playlists', playlistId));
}
