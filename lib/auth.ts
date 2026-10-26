import { NextAuthOptions, DefaultSession } from 'next-auth'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import GoogleProvider from 'next-auth/providers/google'
import { prisma } from '@/lib/prisma'

// Extend NextAuth types
declare module 'next-auth' {
  interface User {
    id: string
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
    id?: string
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
      allowDangerousEmailAccountLinking: true,
    })
  ],
  session: {
    strategy: 'jwt'
  },
  callbacks: {
    async signIn({ user, account }) {
      console.log('SignIn callback triggered for:', user.email, 'via', account?.provider);
      return true;
    },

    async redirect({ url, baseUrl }) {
      if (url.includes('callbackUrl=')) {
        try {
          const urlObj = new URL(url, baseUrl)
          const callbackUrl = urlObj.searchParams.get('callbackUrl')
          if (callbackUrl) {
            const decodedCallback = decodeURIComponent(callbackUrl)
            if (decodedCallback.startsWith('/')) {
              return `${baseUrl}${decodedCallback}`
            }
            if (decodedCallback.startsWith(baseUrl)) {
              return decodedCallback
            }
          }
        } catch {
          // ignore parsing error and continue
        }
      }

      if (url.startsWith('/')) return `${baseUrl}${url}`
      else if (new URL(url).origin === baseUrl) return url
      return baseUrl
    },

    async jwt({ token, user }) {
      // On initial sign-in, user is passed
      if (user) {
        token.id = user.id
        token.role = user.role || 'USER'

        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { id: true, username: true, role: true, email: true }
          })

          if (dbUser) {
            token.id = dbUser.id
            token.role = dbUser.role

            // Ensure username is generated if missing
            if (!dbUser.username && dbUser.email) {
              const baseUsername = dbUser.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '')
              let username = baseUsername || 'user'
              let counter = 1
              while (await prisma.user.findUnique({ where: { username } })) {
                username = `${baseUsername}${counter}`
                counter++
              }
              await prisma.user.update({
                where: { id: dbUser.id },
                data: { username, isVerified: true }
              })
              token.username = username
            } else {
              token.username = dbUser.username || undefined
            }
          }
        } catch (error) {
          console.error('Error in jwt callback fetching dbUser:', error)
        }
      }
      return token
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) || (token.sub as string)
        session.user.username = token.username as string | undefined
        session.user.role = token.role as string | undefined
      }
      return session
    },
  },
  pages: {
    signIn: '/auth/signup',
    error: '/auth/error',
  },
  secret: process.env.NEXTAUTH_SECRET,
}