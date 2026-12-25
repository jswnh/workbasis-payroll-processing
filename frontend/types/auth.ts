export type AuthUser = Readonly<{
  id: string;
  email: string;
  emailVerified: boolean;
}>;

export type AuthResponse = Readonly<{ user: AuthUser }>;
