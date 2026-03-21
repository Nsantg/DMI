import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { UserRole } from "../entity/User";
import { UserInfo } from "../entity/UserInfo";

interface UserWithInfo {
  id: string;
  email: string;
  password: string;
  role: UserRole;
  userInfo?: UserInfo;
  createdAt: Date;
  updatedAt: Date;
  deleted: boolean;
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      role: UserRole;
      name?: string;
      lastName?: string;
    };
  }

  interface User {
    id: string;
    email: string;
    role: UserRole;
    name?: string;
    lastName?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    email: string;
    role: UserRole;
    name?: string;
    lastName?: string;
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

const { initializeDatabase } = await import("../lib/database");
await initializeDatabase();
const { userService } = await import("../service/UserService");
        const user = await userService.findByEmail(credentials.email) as UserWithInfo | null;
        if (!user || user.deleted) {
          throw new Error("Invalid credentials");
        }

        const isValid = await userService.validatePassword(
            user,
            credentials.password
        );
        if (!isValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user.id,
          email: user.email,
          role: user.role,
          name: user.userInfo?.name,
          lastName: user.userInfo?.lastName,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.role = user.role;
        token.name = user.name;
        token.lastName = user.lastName;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.role = token.role;
        session.user.name = token.name;
        session.user.lastName = token.lastName;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
