import { ApiError, OfflineError } from './errors';
import { clearTokens, readTokens, type Tokens, writeTokens } from './tokens';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? '';
// Oturum anahtarı şifresiz yoldan gitmesin. Yerel sunucu, yayın derlemesini simülatörde denemek içindir.
if (!__DEV__ && !/^(https:\/\/|http:\/\/localhost(:|$))/.test(BASE)) throw new Error('Yayın sürümünde sunucu adresi https olmalı');
const TIMEOUT = 20_000;
/** Saat farkı ve yoldaki süre için pay. */
const EARLY = 60_000;

type TokenReply = { accessToken: string; refreshToken: string; expiresIn: number };
type Guest = { secret: string; locale: 'tr' | 'en' };
type Options = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: object | FormData; signal?: AbortSignal; timeout?: number };

let guest: Guest | null = null;
let tokens: Tokens | null | undefined;
let renewing: Promise<Tokens> | null = null;

/** Misafir anahtarı hazır olunca bir kez çağrılır; oturum ilk istekte açılır. */
export function setGuest(next: Guest) {
  guest = next;
}

async function send(path: string, { method = 'GET', body, signal, timeout: limit = TIMEOUT }: Options, accessToken?: string) {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), limit);
  const cancel = () => timeout.abort();
  signal?.addEventListener('abort', cancel);
  const form = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      signal: timeout.signal,
      headers: {
        Accept: 'application/json',
        ...(body && !form && { 'Content-Type': 'application/json' }),
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: form ? body : body && JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new OfflineError();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Ağ geçidinin HTML hata sayfası; durum kodu yeter.
  }
  if (response.ok) return data;
  const problem = data as { code?: string; message?: string } | null;
  throw new ApiError(response.status, problem?.code ?? `http_${response.status}`, problem?.message);
}

/** Giriş yanıtındaki yeni oturumu saklar. */
export async function adoptSession(reply: TokenReply): Promise<Tokens> {
  tokens = {
    accessToken: reply.accessToken, refreshToken: reply.refreshToken, expiresAt: Date.now() + reply.expiresIn * 1000,
  };
  await writeTokens(tokens);
  return tokens;
}

export async function dropSession() {
  tokens = null;
  await clearTokens();
}

async function openSession(old: Tokens | null): Promise<Tokens> {
  if (old) {
    try {
      return await adoptSession((await send('/auth/refresh', { method: 'POST', body: { refreshToken: old.refreshToken } })) as TokenReply);
    } catch (error) {
      // Yalnız sunucu "geçersiz" derse vazgeçilir; ağ hatasında oturum durur.
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      await dropSession();
    }
  }
  if (!guest) throw new Error('Misafir hazır olmadan istek atıldı');
  return adoptSession(
    (await send('/auth/guest', { method: 'POST', body: { deviceSecret: guest.secret, locale: guest.locale } })) as TokenReply,
  );
}

/** Aynı anda gelen istekler tek yenilemeyi bekler; ikinci yenileme sunucuda oturumu kapatırdı. */
function renew(): Promise<Tokens> {
  renewing ??= openSession(tokens ?? null).finally(() => {
    renewing = null;
  });
  return renewing;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  if (tokens === undefined) {
    const saved = await readTokens();
    tokens ??= saved;
  }
  let current = tokens && tokens.expiresAt - EARLY > Date.now() ? tokens : await renew();
  try {
    return (await send(path, options, current.accessToken)) as T;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    // Başka bir istek bu sırada yenilediyse onunki kullanılır.
    current = tokens && tokens.accessToken !== current.accessToken ? tokens : await renew();
    return (await send(path, options, current.accessToken)) as T;
  }
}
