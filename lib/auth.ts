import { NextAuthOptions, DefaultSession } from 'next-auth'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import GoogleProvider from 'next-auth/providers/google'
import { prisma } from '@/lib/prisma'

// Extend NextAuth types
declare module 'next-auth' {
  interface User {
    username?: string
    role?: string
  }
  
  interface Session {
    user: {
      id: string
      username?: string
      role?: string
    } & DefaultSession['user']
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    username?: string
    role?: string
  }
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    })
  ],
  session: {
    strategy: 'jwt'
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      console.log('SignIn callback triggered:', { user, account, profile });
      if (account?.provider === 'google') {
        console.log('Google OAuth sign in attempt');
        try {
          // Check if user exists by email
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email! },
            include: { accounts: true }
          });

          if (!existingUser) {
            console.log('Creating new user with email:', user.email);
            // Generate a username from email
            const baseUsername = user.email!.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
            let username = baseUsername;
            let counter = 1;
            
            // Ensure username is unique
            while (await prisma.user.findUnique({ where: { username } })) {
              username = `${baseUsername}${counter}`;
              counter++;
            }

            // Create the user with all required fields
            await prisma.user.create({
              data: {
                email: user.email!,
                name: user.name || user.email?.split('@')[0] || 'User',
                image: user.image || null,
                username: username,
                emailVerified: new Date(),
                isVerified: true,
                role: 'USER',
                accounts: {
                  create: {
                    type: account.type,
                    provider: account.provider,
                    providerAccountId: account.providerAccountId,
                    refresh_token: account.refresh_token,
                    access_token: account.access_token,
                    expires_at: account.expires_at,
                    token_type: account.token_type,
                    scope: account.scope,
                    id_token: account.id_token
                  }
                }
              }
            });
            return true;
          }
          return true;
        } catch (error) {
          console.error('Error in signIn callback:', error);
          return false;
        }
      }
      return true;
    },
    
    async redirect({ url, baseUrl }) {
      // If there's a callbackUrl in the URL, use it
      if (url.includes('callbackUrl=')) {
        const urlObj = new URL(url, baseUrl)
        const callbackUrl = urlObj.searchParams.get('callbackUrl')
        if (callbackUrl) {
          // Decode the callback URL and return it if it's on the same origin
          const decodedCallback = decodeURIComponent(callbackUrl)
          if (decodedCallback.startsWith('/')) {
            return `${baseUrl}${decodedCallback}`
          }
          if (decodedCallback.startsWith(baseUrl)) {
            return decodedCallback
          }
        }
      }
      
      // Allows relative callback URLs
      if (url.startsWith("/")) return `${baseUrl}${url}`
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url
      return baseUrl
    },
    async jwt({ token, user }) {
      if (user) {
        return {
          ...token,
          username: user.username,
          role: user.role,
        }
      }
      return token
    },
    async session({ session, token }) {
      return {
        ...session,
        user: {
          ...session.user,
          id: token.sub,
          username: token.username,
          role: token.role,
        }
      }
    },
  },
  pages: {
    signIn: '/auth/signup',
    error: '/auth/error',
  },
  secret: process.env.NEXTAUTH_SECRET,
}