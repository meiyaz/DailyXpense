import postgres from 'postgres';

export function connect(address, options) {
  const local = ['localhost', '127.0.0.1'].includes(new URL(address).hostname);
  // prepare is off because a pooler can give every question another connection
  return postgres(address, { ssl: local ? false : 'require', prepare: false, connect_timeout: 10, onnotice: () => {}, ...options });
}
