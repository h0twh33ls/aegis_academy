import {
  changePasswordAndRotateSessions, createSession, createUser, findUserByEmail, updateUserPassword,
} from '../db.js';
import { hashPassword, passwordHashNeedsRehash, verifyPassword } from '../auth.js';

export async function registerAccount({ name, email, password }) {
  if (await findUserByEmail(email)) return null;
  const user = await createUser({ name, email, passwordHash: hashPassword(password) });
  if (!user) return null;
  const session = await createSession(user.id);
  return { user, ...session };
}

export async function authenticateAccount({ email, password }) {
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) return null;
  if (passwordHashNeedsRehash(user.passwordHash)) {
    await updateUserPassword(user.id, hashPassword(password));
  }
  const session = await createSession(user.id);
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
    },
    ...session,
  };
}

export async function changeAccountPassword({ email, currentPassword, nextPassword }) {
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(currentPassword, user.passwordHash)) return null;
  const session = await changePasswordAndRotateSessions(user.id, hashPassword(nextPassword));
  return session ? { user, ...session } : null;
}
