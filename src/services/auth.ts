import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { User } from '../types';

function mapUser(fbUser: FirebaseUser, name?: string | null, createdAt?: string): User {
  return {
    id: fbUser.uid,
    name: name ?? fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'Usuário',
    email: fbUser.email ?? '',
    createdAt: createdAt ?? new Date(fbUser.metadata.creationTime ?? Date.now()).toISOString(),
  };
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
}): Promise<User> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!name) throw new Error('Informe seu nome.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('E-mail inválido.');
  if (password.length < 6) throw new Error('A senha deve ter ao menos 6 caracteres.');

  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: name });

  await setDoc(doc(db, 'users', credential.user.uid), {
    name,
    email,
    createdAt: serverTimestamp(),
  });

  return mapUser(credential.user, name);
}

export async function login(email: string, password: string): Promise<User> {
  const normalized = email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(auth, normalized, password);
  const profileSnap = await getDoc(doc(db, 'users', credential.user.uid));
  const profile = profileSnap.data();
  return mapUser(credential.user, profile?.name, profile?.createdAt?.toDate()?.toISOString());
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export async function getCurrentUser(): Promise<User | null> {
  const fbUser = auth.currentUser;
  if (!fbUser) return null;
  const profileSnap = await getDoc(doc(db, 'users', fbUser.uid));
  const profile = profileSnap.data();
  return mapUser(fbUser, profile?.name, profile?.createdAt?.toDate()?.toISOString());
}

export function subscribeToAuthChanges(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      cb(null);
      return;
    }
    const profileSnap = await getDoc(doc(db, 'users', fbUser.uid));
    const profile = profileSnap.data();
    cb(mapUser(fbUser, profile?.name, profile?.createdAt?.toDate()?.toISOString()));
  });
}
