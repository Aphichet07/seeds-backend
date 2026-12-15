// Runs once at startup. If a required variable is missing, the app stops
// immediately with a clear message instead of failing on the first request.
export function validateEnv(config: Record<string, unknown>) {
  const url = config.DATABASE_URL;
  if (typeof url !== 'string' || !/^postgres(ql)?:\/\//.test(url)) {
    throw new Error('DATABASE_URL is missing or invalid.');
  }

  const secret = config.JWT_SECRET;
  if (typeof secret !== 'string' || Buffer.from(secret, 'base64').length < 32) {
    throw new Error('JWT_SECRET must be at least 32 random bytes (base64).');
  }

  for (const name of [
    'GOOGLE_CLIENT_ID',
    'ENTRA_CLIENT_ID',
    'RESEND_API_KEY',
    'MAIL_FROM',
  ]) {
    if (typeof config[name] !== 'string' || !config[name]) {
      throw new Error(`${name} is missing.`);
    }
  }

  // หน้า frontend ที่ลิงก์ในอีเมลชี้ไป เช่น http://localhost:5173
  const appUrl = config.APP_URL;
  if (typeof appUrl !== 'string' || !/^https?:\/\/[^/]/.test(appUrl)) {
    throw new Error(
      'APP_URL is missing or invalid (e.g. http://localhost:5173).',
    );
  }
  return config;
}
