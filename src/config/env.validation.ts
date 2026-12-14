export function validateEnv(config: Record<string, unknown>) {
  const url = config.DATABASE_URL;
  if (typeof url !== 'string' || !/^postgres(ql)?:\/\//.test(url)) {
    throw new Error('DATABASE_URL is missing or invalid.');
  }
  return config;
}