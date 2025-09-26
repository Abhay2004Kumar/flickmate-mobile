# FlickMate - Your Ultimate Movie Companion

[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![NextAuth.js](https://img.shields.io/badge/NextAuth.js-000000?style=for-the-badge&logo=nextauth&logoColor=white)](https://next-auth.js.org/)

FlickMate is a modern, feature-rich movie discovery and community platform built with Next.js, TypeScript, and Prisma. Discover trending movies, participate in discussions, vote in polls, and connect with other movie enthusiasts.

## 🌟 Features

- 🎬 **Discover Movies**: Browse trending, popular, and upcoming movies
- 🔍 **Advanced Search**: Find movies by title, genre, release year, and more
- 💬 **Community Discussions**: Engage with other users in movie discussions
- 📊 **Polls & Voting**: Create and participate in movie-related polls
- 🏆 **Achievements & Badges**: Earn badges for your contributions
- 👥 **User Profiles**: Customize your profile and track your activity
- 🤖 **AI-Powered Recommendations**: Get personalized movie suggestions
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices

## 🚀 Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MongoDB with Prisma ORM
- **Authentication**: NextAuth.js
- **UI Components**:  Shadcn/ui
- **State Management**: React Query
- **Styling**: Tailwind CSS
- **Deployment**: Vercel
- **Other Tools**: ESLint, TypeScript

## 🛠️ Prerequisites

- Node.js 18.0.0 or later
- npm or yarn
- MongoDB database
- TMDB API key (for movie data)
- OMDB API key (for TV Series data)
- Google Generative AI API key (for AI features)

## 🚀 Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/Abhay2004Kumar/flickmate.git
   cd flickmate
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory and add the following variables:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/flickmate?schema=public"
   NEXTAUTH_SECRET=your_nextauth_secret
   NEXTAUTH_URL=http://localhost:3000
   TMDB_API_KEY=your_tmdb_api_key
   GEMINI_API_KEY=your_gemini_api_key
   ```

4. **Set up the database**
   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```

5. **Run the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

6. **Open your browser**
   Visit [http://localhost:3000](http://localhost:3000) to see the application in action.

## 📂 Project Structure

```
flickmate/
├── app/                    # App router
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── community/         # Community features
│   ├── movies/            # Movie-related pages
│   └── ...
├── components/            # Reusable components
├── lib/                   # Utility functions and configurations
├── prisma/                # Prisma schema and migrations
├── public/                # Static assets
└── styles/                # Global styles
```

## 🔧 Available Scripts

- `npm run dev` - Start the development server
- `npm run build` - Build the application for production
- `npm start` - Start the production server
- `npm run lint` - Run ESLint
- `npx prisma studio` - Open Prisma Studio to view and edit the database

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a new branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [TMDB](https://www.themoviedb.org/) for the movie data
- [Next.js](https://nextjs.org/) for the amazing framework
- [Shadcn/ui](https://ui.shadcn.com/) for the beautiful components
- All the open-source libraries that made this project possible
