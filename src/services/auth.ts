import { StorageKeys, readJson, writeJson, removeKey } from './storage';
import type { StoredUser, User } from '../types';

function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    hash = (hash * 31 + password.charCodeAt(i)) | 0;
  }
  return `h_${hash.toString(36)}_${password.length}`;
}

function toPublicUser(user: StoredUser): User {
  const { passwordHash: _omit, ...rest } = user;
  return rest;
}

export async function listUsers(): Promise<StoredUser[]> {
  return readJson<StoredUser[]>(StorageKeys.Users, []);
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

  const users = await listUsers();
  if (users.some((u) => u.email === email)) {
    throw new Error('Já existe um usuário com este e-mail.');
  }

  const user: StoredUser = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name,
    email,
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };

  await writeJson(StorageKeys.Users, [...users, user]);
  await writeJson(StorageKeys.Session, { userId: user.id });
  return toPublicUser(user);
}

export async function login(email: string, password: string): Promise<User> {
  const users = await listUsers();
  const normalized = email.trim().toLowerCase();
  const user = users.find((u) => u.email === normalized);
  if (!user || user.passwordHash !== hashPassword(password)) {
    throw new Error('Credenciais inválidas.');
  }
  await writeJson(StorageKeys.Session, { userId: user.id });
  return toPublicUser(user);
}

export async function logout(): Promise<void> {
  await removeKey(StorageKeys.Session);
}

export async function getCurrentUser(): Promise<User | null> {
  const session = await readJson<{ userId?: string }>(StorageKeys.Session, {});
  if (!session.userId) return null;
  const users = await listUsers();
  const user = users.find((u) => u.id === session.userId);
  return user ? toPublicUser(user) : null;
}
