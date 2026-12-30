import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  ApiRequestError,
  apiRequest,
  getAuthTokenRevision,
  setAuthToken,
  type AuthUser,
} from "@/services/api";

type SignInWithAccountNumberParams = {
  accountNumber: string;
  password: string;
};

type SignInWithEmailParams = {
  email: string;
  password: string;
};

type ConsumerLoginResponse = {
  token: string;
  user: AuthUser;
};

const loginRateLimitMaxAttempts = 10; //MAXIMUM NUMBER OF LOGIN ATTEMPTS ALLOWED WITHIN THE RATE LIMIT WINDOW
const loginRateLimitWindowMs = 5 * 60 * 1000; //RATE LIMIT WINDOW IN MILLISECONDS (5 MINUTES)
const loginRateLimitKeyPrefix = "login_attempts_v1";

function hashRateLimitKey(value: string): string {
  // Pure JS FNV-1a 64-bit-ish pair so raw account numbers/emails are never stored in AsyncStorage keys.
  const normalized = value.trim().toLowerCase();
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193);
    h2 = Math.imul(h2 ^ code, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

function getRateLimitKey(accountNumber: string): string {
  return `${loginRateLimitKeyPrefix}:${hashRateLimitKey(accountNumber)}`;
}

function pruneOldAttempts(attempts: number[], nowMs: number): number[] {
  return attempts.filter(
    (attemptMs) => nowMs - attemptMs < loginRateLimitWindowMs,
  );
}


async function readAttempts(accountNumber: string): Promise<number[]> {
  const key = getRateLimitKey(accountNumber);
  const raw = await AsyncStorage.getItem(key);

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((value): value is number => typeof value === "number");
  } catch {
    return [];
  }
}

async function writeAttempts(
  accountNumber: string,
  attempts: number[],
): Promise<void> {
  const key = getRateLimitKey(accountNumber);
  await AsyncStorage.setItem(key, JSON.stringify(attempts));
}

async function clearAttempts(accountNumber: string): Promise<void> {
  const key = getRateLimitKey(accountNumber);
  await AsyncStorage.removeItem(key);
}

async function assertRateLimit(accountNumber: string): Promise<void> {
  const nowMs = Date.now();
  const attempts = await readAttempts(accountNumber);
  const activeAttempts = pruneOldAttempts(attempts, nowMs);

  if (activeAttempts.length >= loginRateLimitMaxAttempts) {
    const earliestAttempt = activeAttempts[0];
    const waitMs = loginRateLimitWindowMs - (nowMs - earliestAttempt);
    throw new ApiRequestError('Too many requests. Try again later.',429,undefined,'request',false,'LOGIN_RATE_LIMITED',Math.ceil(waitMs/1000));
  }

  if (activeAttempts.length !== attempts.length) {
    await writeAttempts(accountNumber, activeAttempts);
  }
}

async function registerFailedAttempt(accountNumber: string): Promise<void> {
  const nowMs = Date.now();
  const attempts = await readAttempts(accountNumber);
  const activeAttempts = pruneOldAttempts(attempts, nowMs);
  activeAttempts.push(nowMs);
  await writeAttempts(accountNumber, activeAttempts);
}

function normalizeAccountNumber(value: string): string {
  return value.trim();
}

function normalizePassword(value: string): string {
  return value;
}

function resolveConsumerUsernameByAccountNumber(
  accountNumber: string,
): string | null {
  const normalizedAccountNumber = normalizeAccountNumber(accountNumber);

  if (!normalizedAccountNumber) {
    return null;
  }

  return normalizedAccountNumber;
}

export async function signInWithAccountNumber(
  { accountNumber, password }: SignInWithAccountNumberParams,
  isCurrent?: () => boolean,
): Promise<ConsumerLoginResponse> {
  const tokenRevision = getAuthTokenRevision();
  const normalizedAccountNumber = normalizeAccountNumber(accountNumber);
  const normalizedPassword = normalizePassword(password);

  if (!normalizedAccountNumber || !normalizedPassword) {
    throw new Error("Account number and password are required.");
  }

  await assertRateLimit(normalizedAccountNumber);

  const username = resolveConsumerUsernameByAccountNumber(
    normalizedAccountNumber,
  );

  if (!username) {
    await registerFailedAttempt(normalizedAccountNumber);
    throw new Error("Invalid account number or password.");
  }

  let login: ConsumerLoginResponse;
  try {
    login = await apiRequest<ConsumerLoginResponse>(
      "/api/auth/sign-in/username",
      {
        method: "POST",
        body: JSON.stringify({
          username,
          password: normalizedPassword,
        }),
      },
      { authToken: null },
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status !== 401) {
      throw error;
    }

    await registerFailedAttempt(normalizedAccountNumber);
    throw new Error("Invalid account number or password.");
  }

  if (login.user.role !== "consumer") {
    throw new Error("This app only supports consumer accounts.");
  }

  await setAuthToken(login.token, {
    expectedRevision: tokenRevision,
    isCurrent,
  });
  await clearAttempts(normalizedAccountNumber);
  return login;
}

export async function signInWithEmail(
  { email, password }: SignInWithEmailParams,
  isCurrent?: () => boolean,
): Promise<ConsumerLoginResponse> {
  const tokenRevision = getAuthTokenRevision();
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error("Email and password are required.");
  }

  const rateKey = `email:${normalizedEmail}`;
  await assertRateLimit(rateKey);

  let login: ConsumerLoginResponse;
  try {
    login = await apiRequest<ConsumerLoginResponse>(
      "/api/auth/sign-in/username",
      {
        method: "POST",
        body: JSON.stringify({ mode: "email", email: normalizedEmail, password }),
      },
      { authToken: null },
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status !== 401) {
      throw error;
    }

    await registerFailedAttempt(rateKey);
    throw new Error("Invalid email or password.");
  }
  if (login.user.role !== "consumer") {
    throw new Error("This app only supports consumer accounts.");
  }

  await setAuthToken(login.token, {
    expectedRevision: tokenRevision,
    isCurrent,
  });
  await clearAttempts(rateKey);
  return login;
}

export async function changeConsumerPassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword?: string,
): Promise<void> {
  await apiRequest<{ ok: true }>("/api/mobile/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
  });
}

export type PasswordChangeStatus = {
  state: "verify" | "verified" | "complete";
  flowId?: string | null;
  verificationExpiresAt?: string | null;
  cooldownUntil?: string | null;
  serverNow: string;
};

export function requestPasswordChange(
  body: { action: "status" | "verify" | "change" | "cancel"; flowId?: string | null; currentPassword?: string; newPassword?: string; confirmPassword?: string },
  authToken: string,
) {
  return apiRequest<PasswordChangeStatus>("/api/mobile/auth/change-password", {
    method: "POST", body: JSON.stringify(body),
  }, { authToken });
}

export function requestAccountVerification(
  purpose: "account-link" | "account-unlink" | "profile-edit",
  body: { action: "status" | "verify" | "cancel"; currentPassword?: string; flowId?: string | null; serviceAccountId?: string; accessRevision?: number },
  authToken: string,
) {
  return apiRequest<PasswordChangeStatus>("/api/mobile/auth/" + purpose + "-verification", {
    method: "POST", body: JSON.stringify(body),
  }, { authToken });
}
