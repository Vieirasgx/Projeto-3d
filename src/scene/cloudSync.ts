import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  AvatarGender,
  DoorGroup,
  FootballScores,
  MissionId,
  MultiplayerPlayer,
  SkyPreset,
  SprayStroke,
} from './data';

const BOOTSTRAP_ADMIN_EMAIL = 'gabrielsousavieiralemesg@gmail.com';

export interface CloudPodiumEntry {
  key: string;
  name: string;
  color: string;
  score: number;
  goals: number;
}

export interface CloudRoomSnapshot {
  roomId: string;
  ownerUid: string;
  adoptions: Record<string, string>;
  exhibitionLikes: Record<string, number>;
  doors: Record<DoorGroup, boolean>;
  footballScores: FootballScores;
  gardenHealth: number;
  compostLevel: number;
  skyPreset: SkyPreset;
  rain: boolean;
  chalkboardText: string;
}

export interface CloudUserProgress {
  displayName: string;
  shirtColor: string;
  gender: AvatarGender;
  score: number;
  goals: number;
  seedsCollected: string[];
  likedProjects: string[];
  missions: MissionId[];
  stamps: number[];
}

function sanitizeRoomId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  return cleaned || 'escola';
}

function sanitizeHexColor(raw: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : '#e07a1f';
}

function sanitizeName(raw: string): string {
  const cleaned = raw.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 18);
  return cleaned || 'Visitante';
}

function clampNum(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function sanitizeAdoptions(raw: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  Object.entries(raw || {}).slice(0, 7).forEach(([k, v]) => {
    if (/^[0-6]$/.test(k) && typeof v === 'string' && v.trim()) {
      out[k] = v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    }
  });
  return out;
}

function sanitizeLikes(raw: Record<string, number>): Record<string, number> {
  const base: Record<string, number> = {
    'proj-pneus': 0,
    'proj-compostagem': 0,
    'proj-sala1-3': 0,
    'proj-sala1-4': 0,
    'proj-irrigacao': 0,
  };
  Object.entries(raw || {}).slice(0, 10).forEach(([k, v]) => {
    if (/^[a-zA-Z0-9_-]{1,36}$/.test(k)) {
      base[k] = Math.round(clampNum(Number(v), 0, 99999));
    }
  });
  return base;
}

function sanitizeStrokes(raw: SprayStroke[]): SprayStroke[] {
  return raw.slice(-450).map((s, idx) => {
    const out: SprayStroke = {
      id: String(s.id || `sp_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `sp_${idx}`,
      x: Number(clampNum(s.x, -66, 22).toFixed(3)),
      y: Number(clampNum(s.y, 0.02, 12).toFixed(3)),
      z: Number(clampNum(s.z, -51, 63).toFixed(3)),
      nx: Number(clampNum(s.nx, -1, 1).toFixed(3)),
      ny: Number(clampNum(s.ny, -1, 1).toFixed(3)),
      nz: Number(clampNum(s.nz, -1, 1).toFixed(3)),
      color: sanitizeHexColor(s.color),
      size: Number(clampNum(s.size, 0.08, 0.65).toFixed(3)),
    };
    if (
      typeof s.px === 'number' &&
      Number.isFinite(s.px) &&
      typeof s.py === 'number' &&
      Number.isFinite(s.py) &&
      typeof s.pz === 'number' &&
      Number.isFinite(s.pz)
    ) {
      out.px = Number(clampNum(s.px, -66, 22).toFixed(3));
      out.py = Number(clampNum(s.py, 0.02, 12).toFixed(3));
      out.pz = Number(clampNum(s.pz, -51, 63).toFixed(3));
    }
    return out;
  });
}

function sanitizePodiumEntries(raw: CloudPodiumEntry[]): CloudPodiumEntry[] {
  return [...raw]
    .sort((a, b) => b.score - a.score || b.goals - a.goals)
    .slice(0, 20)
    .map((e, idx) => ({
      key: String(e.key || `p_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `p_${idx}`,
      name: sanitizeName(e.name),
      color: sanitizeHexColor(e.color),
      score: Math.round(clampNum(e.score, 0, 99999)),
      goals: Math.round(clampNum(e.goals, 0, 9999)),
    }));
}

export function subscribeRoomCloud(
  rawRoomId: string,
  callbacks: {
    onRoom: (room: CloudRoomSnapshot) => void;
    onMural: (strokes: SprayStroke[]) => void;
    onPodium: (entries: CloudPodiumEntry[]) => void;
  }
): () => void {
  const roomId = sanitizeRoomId(rawRoomId);
  const roomPath = `rooms/${roomId}`;
  const muralPath = `rooms/${roomId}/mural/current`;
  const podiumPath = `rooms/${roomId}/podium/top`;

  const unsubRoom = onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      callbacks.onRoom({
        roomId,
        ownerUid: String(d.ownerUid || ''),
        adoptions: (d.adoptions as Record<string, string>) || {},
        exhibitionLikes: (d.exhibitionLikes as Record<string, number>) || {},
        doors: (d.doors as Record<DoorGroup, boolean>) || { rua: false, azul: false, esc: false },
        footballScores: (d.footballScores as FootballScores) || { quadra: [0, 0], mini: [0, 0] },
        gardenHealth: Number(d.gardenHealth ?? 68),
        compostLevel: Number(d.compostLevel ?? 35),
        skyPreset: (d.skyPreset as SkyPreset) || 'dia',
        rain: Boolean(d.rain),
        chalkboardText: String(d.chalkboardText || 'Horta Escolar 3D'),
      });
    },
    (err) => handleFirestoreError(err, OperationType.GET, roomPath)
  );

  const unsubMural = onSnapshot(
    doc(db, 'rooms', roomId, 'mural', 'current'),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      if (Array.isArray(d.strokes)) {
        callbacks.onMural(d.strokes as SprayStroke[]);
      }
    },
    (err) => handleFirestoreError(err, OperationType.GET, muralPath)
  );

  const unsubPodium = onSnapshot(
    doc(db, 'rooms', roomId, 'podium', 'top'),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      if (Array.isArray(d.entries)) {
        callbacks.onPodium(d.entries as CloudPodiumEntry[]);
      }
    },
    (err) => handleFirestoreError(err, OperationType.GET, podiumPath)
  );

  return () => {
    unsubRoom();
    unsubMural();
    unsubPodium();
  };
}

export async function ensureRoomDocument(
  rawRoomId: string,
  user: User,
  seed: Omit<CloudRoomSnapshot, 'roomId' | 'ownerUid'>
): Promise<string> {
  const roomId = sanitizeRoomId(rawRoomId);
  const path = `rooms/${roomId}`;
  const ref = doc(db, 'rooms', roomId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return String(snap.data().ownerUid || '');
    }
    await setDoc(ref, {
      roomId,
      ownerUid: user.uid,
      adoptions: sanitizeAdoptions(seed.adoptions),
      exhibitionLikes: sanitizeLikes(seed.exhibitionLikes),
      doors: {
        rua: Boolean(seed.doors.rua),
        azul: Boolean(seed.doors.azul),
        esc: Boolean(seed.doors.esc),
      },
      footballScores: {
        quadra: [
          Math.round(clampNum(seed.footballScores.quadra[0], 0, 999)),
          Math.round(clampNum(seed.footballScores.quadra[1], 0, 999)),
        ],
        mini: [
          Math.round(clampNum(seed.footballScores.mini[0], 0, 999)),
          Math.round(clampNum(seed.footballScores.mini[1], 0, 999)),
        ],
      },
      gardenHealth: Math.round(clampNum(seed.gardenHealth, 0, 100)),
      compostLevel: Math.round(clampNum(seed.compostLevel, 0, 100)),
      skyPreset: seed.skyPreset || 'dia',
      rain: Boolean(seed.rain),
      chalkboardText: String(seed.chalkboardText || 'Horta Escolar 3D').slice(0, 120),
      updatedByUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return user.uid;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveRoomWorldState(
  rawRoomId: string,
  user: User,
  roomOwnerUid: string,
  state: Omit<CloudRoomSnapshot, 'roomId' | 'ownerUid'>
): Promise<void> {
  const roomId = sanitizeRoomId(rawRoomId);
  const path = `rooms/${roomId}`;
  const effectiveOwner = await ensureRoomDocument(roomId, user, state);
  const canEditSky =
    user.email === BOOTSTRAP_ADMIN_EMAIL || (effectiveOwner || roomOwnerUid) === user.uid;

  const patch: Record<string, unknown> = {
    adoptions: sanitizeAdoptions(state.adoptions),
    exhibitionLikes: sanitizeLikes(state.exhibitionLikes),
    doors: {
      rua: Boolean(state.doors.rua),
      azul: Boolean(state.doors.azul),
      esc: Boolean(state.doors.esc),
    },
    footballScores: {
      quadra: [
        Math.round(clampNum(state.footballScores.quadra[0], 0, 999)),
        Math.round(clampNum(state.footballScores.quadra[1], 0, 999)),
      ],
      mini: [
        Math.round(clampNum(state.footballScores.mini[0], 0, 999)),
        Math.round(clampNum(state.footballScores.mini[1], 0, 999)),
      ],
    },
    gardenHealth: Math.round(clampNum(state.gardenHealth, 0, 100)),
    compostLevel: Math.round(clampNum(state.compostLevel, 0, 100)),
    chalkboardText: String(state.chalkboardText || 'Horta Escolar 3D').slice(0, 120),
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };

  if (canEditSky) {
    patch.skyPreset = state.skyPreset || 'dia';
    patch.rain = Boolean(state.rain);
  }

  try {
    await updateDoc(doc(db, 'rooms', roomId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveRoomMural(
  rawRoomId: string,
  user: User,
  strokes: SprayStroke[],
  fallbackRoom: Omit<CloudRoomSnapshot, 'roomId' | 'ownerUid'>
): Promise<void> {
  const roomId = sanitizeRoomId(rawRoomId);
  const path = `rooms/${roomId}/mural/current`;
  await ensureRoomDocument(roomId, user, fallbackRoom);
  const cleanStrokes = sanitizeStrokes(strokes);
  const ref = doc(db, 'rooms', roomId, 'mural', 'current');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        roomId,
        strokes: cleanStrokes,
        updatedByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        strokes: cleanStrokes,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveRoomPodium(
  rawRoomId: string,
  user: User,
  entries: CloudPodiumEntry[],
  fallbackRoom: Omit<CloudRoomSnapshot, 'roomId' | 'ownerUid'>
): Promise<void> {
  const roomId = sanitizeRoomId(rawRoomId);
  const path = `rooms/${roomId}/podium/top`;
  await ensureRoomDocument(roomId, user, fallbackRoom);
  const cleanEntries = sanitizePodiumEntries(entries);
  const ref = doc(db, 'rooms', roomId, 'podium', 'top');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        roomId,
        entries: cleanEntries,
        updatedByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        entries: cleanEntries,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadOrCreateUserCloudProfile(
  user: User,
  defaults: CloudUserProgress
): Promise<CloudUserProgress> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const userRef = doc(db, 'users', user.uid);
  const privRef = doc(db, 'users', user.uid, 'private', 'info');

  if (user.email) {
    try {
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid: user.uid,
          email: user.email.slice(0, 160),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, privatePath);
    }
  }

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const d = snap.data();
      return {
        displayName: sanitizeName(String(d.displayName || defaults.displayName)),
        shirtColor: sanitizeHexColor(String(d.shirtColor || defaults.shirtColor)),
        gender: d.gender === 'feminino' ? 'feminino' : 'masculino',
        score: Math.round(clampNum(Number(d.score ?? 0), 0, 99999)),
        goals: Math.round(clampNum(Number(d.goals ?? 0), 0, 9999)),
        seedsCollected: Array.isArray(d.seedsCollected) ? (d.seedsCollected as string[]).slice(0, 12) : [],
        likedProjects: Array.isArray(d.likedProjects) ? (d.likedProjects as string[]).slice(0, 10) : [],
        missions: Array.isArray(d.missions) ? (d.missions as MissionId[]).slice(0, 6) : [],
        stamps: Array.isArray(d.stamps) ? (d.stamps as number[]).slice(0, 12) : [],
      };
    }

    const initialPayload = {
      uid: user.uid,
      displayName: sanitizeName(defaults.displayName || user.displayName || 'Visitante'),
      shirtColor: sanitizeHexColor(defaults.shirtColor),
      gender: defaults.gender === 'feminino' ? 'feminino' : 'masculino',
      score: Math.round(clampNum(defaults.score, 0, 99999)),
      goals: Math.round(clampNum(defaults.goals, 0, 9999)),
      seedsCollected: defaults.seedsCollected.slice(0, 12).map((s) => String(s).slice(0, 24)),
      likedProjects: defaults.likedProjects.slice(0, 10).map((s) => String(s).slice(0, 40)),
      missions: defaults.missions.slice(0, 6).map((s) => String(s).slice(0, 20)),
      stamps: defaults.stamps.slice(0, 12).map((n) => Math.round(clampNum(n, 0, 20))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, initialPayload);
    return {
      ...defaults,
      displayName: initialPayload.displayName,
      shirtColor: initialPayload.shirtColor,
      gender: initialPayload.gender as AvatarGender,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function saveUserCloudProgress(user: User, progress: CloudUserProgress): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    await updateDoc(ref, {
      displayName: sanitizeName(progress.displayName),
      shirtColor: sanitizeHexColor(progress.shirtColor),
      gender: progress.gender === 'feminino' ? 'feminino' : 'masculino',
      score: Math.round(clampNum(progress.score, 0, 99999)),
      goals: Math.round(clampNum(progress.goals, 0, 9999)),
      seedsCollected: progress.seedsCollected.slice(0, 12).map((s) => String(s).slice(0, 24)),
      likedProjects: progress.likedProjects.slice(0, 10).map((s) => String(s).slice(0, 40)),
      missions: progress.missions.slice(0, 6).map((s) => String(s).slice(0, 20)),
      stamps: progress.stamps.slice(0, 12).map((n) => Math.round(clampNum(n, 0, 20))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function mergePodiumRankings(
  cloudEntries: CloudPodiumEntry[],
  livePlayers: MultiplayerPlayer[]
): CloudPodiumEntry[] {
  const map = new Map<string, CloudPodiumEntry>();
  cloudEntries.forEach((e) => {
    const k = e.name.trim().toLowerCase();
    if (k) map.set(k, e);
  });
  livePlayers.forEach((p) => {
    const k = p.name.trim().toLowerCase();
    if (!k) return;
    const prev = map.get(k);
    if (!prev || p.score >= prev.score) {
      map.set(k, {
        key: k.replace(/[^a-z0-9_-]/g, '').slice(0, 36) || p.id.slice(0, 36),
        name: sanitizeName(p.name),
        color: sanitizeHexColor(p.color),
        score: Math.round(clampNum(p.score, 0, 99999)),
        goals: Math.round(clampNum(p.goals, 0, 9999)),
      });
    }
  });
  return Array.from(map.values())
    .sort((a, b) => b.score - a.score || b.goals - a.goals)
    .slice(0, 100);
}
