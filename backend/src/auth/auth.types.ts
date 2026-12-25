export type AuthUser = Readonly<{
  id: string;
  email: string;
  emailVerified: boolean;
}>;

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}
