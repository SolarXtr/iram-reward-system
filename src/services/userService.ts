/**
 * Cloudflare D1 User Profile & Registry Service for Med NU Research Reward System
 * Communicates with backend at https://iram-backend.tinnakornh.workers.dev/api/users
 * Extending the central `irUser` table in Cloudflare D1 as Single Source of Truth
 */

import { UserProfile } from '../types';
import { buildRewardApiHeaders } from './apiAuthHeaders';
import { 
  getStoredUsersRegistry, 
  saveStoredUsersRegistry, 
  stripDeprecatedUserPii
} from '../data/userProfile';

const API_BASE_URL = 'https://iram-backend.tinnakornh.workers.dev/api/users';

async function getAuthHeaders(): Promise<Record<string, string>> {
  return buildRewardApiHeaders();
}

/**
 * Fetch all users from Cloudflare D1 (irUser + irResearcherProfile)
 * Fallback to localStorage if offline.
 */
export async function fetchUsersFromD1(): Promise<UserProfile[]> {
  try {
    const response = await fetch(API_BASE_URL, {
      headers: await getAuthHeaders(),
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch users: HTTP ${response.status}`);
    }
    const data: UserProfile[] = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      const sanitized = data.map((u) => stripDeprecatedUserPii(u));
      saveStoredUsersRegistry(sanitized);
      return sanitized;
    }
  } catch (error) {
    console.warn('Error fetching users from D1, using local registry cache:', error);
  }
  return getStoredUsersRegistry();
}

/**
 * Fetch a single user profile from D1 by email
 */
export async function fetchUserProfileByEmailFromD1(email: string): Promise<UserProfile | null> {
  if (!email) return null;
  try {
    const response = await fetch(`${API_BASE_URL}/profile/${encodeURIComponent(email.trim().toLowerCase())}`, {
      headers: await getAuthHeaders(),
    });
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch profile: HTTP ${response.status}`);
    }
    const user: UserProfile = await response.json();
    return stripDeprecatedUserPii(user);
  } catch (error) {
    console.warn(`Error fetching profile for ${email} from D1:`, error);
    const local = getStoredUsersRegistry().find((u) => u.email.toLowerCase() === email.toLowerCase());
    return local || null;
  }
}

/**
 * Update an existing user profile in Cloudflare D1 (irUser + irResearcherProfile)
 */
export async function updateUserProfileInD1(userId: string, updates: Partial<UserProfile>): Promise<boolean> {
  const targetKey = (userId || updates.id || updates.email || '').trim();
  if (!targetKey) {
    throw new Error('ไม่พบรหัสผู้ใช้หรืออีเมลสำหรับการอัปเดตข้อมูล');
  }

  const { bankName: _bn, bankAccountNo: _ba, idCardNo: _id, ...cleanUpdates } = updates;
  let lastError: Error = new Error('Cloud sync failed');

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(`${API_BASE_URL}/profile/${encodeURIComponent(targetKey)}`, {
        method: 'PUT',
        headers: {
          ...await getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cleanUpdates),
      });

      if (response.ok) {
        return true;
      }

      lastError = new Error(`Failed to update profile: HTTP ${response.status}`);

      if (attempt === 0 && (response.status === 429 || response.status >= 500)) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }

      throw lastError;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Cloud sync failed');
      if (attempt === 0 && !(error instanceof Error && error.message.startsWith('Failed to update profile: HTTP'))) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }
      throw lastError;
    }
  }

  console.error('Error updating user profile in D1:', lastError);
  throw lastError;
}

/**
 * Create or Upsert user in Cloudflare D1 (irUser)
 */
export async function createUserInD1(user: Partial<UserProfile>): Promise<{ id: string; email: string }> {
  try {
    const { bankName: _bn, bankAccountNo: _ba, idCardNo: _id, ...cleanUser } = user;
    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: {
        ...await getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(cleanUser),
    });

    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const errorMessage = result && typeof result === 'object' && 'error' in result
        ? String(result.error)
        : `HTTP error ${response.status}`;
      throw new Error(errorMessage);
    }

    if (!result || typeof result !== 'object' || !('id' in result) || !('email' in result)) {
      throw new Error('Invalid user creation response from D1');
    }

    return result as { id: string; email: string };
  } catch (error) {
    console.error('Failed to create user in D1:', error);
    throw error;
  }
}

export async function deleteUserFromD1(userId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/profile/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Failed to delete user: HTTP ${response.status}`);
  }
}
