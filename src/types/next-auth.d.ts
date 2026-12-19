import type { DefaultSession } from 'next-auth';

export type AppRole = 'ADMIN' | 'VISITOR';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: AppRole;
      tokenVersion: number;
    } & DefaultSession['user'];
  }

  interface User {
    role?: AppRole;
    tokenVersion?: number;
  }
}
