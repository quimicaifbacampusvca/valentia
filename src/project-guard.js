// The two games must never share a backend.
export const VALENTIA_URL = 'https://lqbhqnuegcsiozribmvk.supabase.co';
export function isValentiaConfig(config) {
  return (
    config?.url === VALENTIA_URL &&
    typeof config.key === 'string' &&
    /^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key)
  );
}
