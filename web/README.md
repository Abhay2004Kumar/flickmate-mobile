# FlickMate - Your Ultimate Movie Companion

[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![NextAuth.js](https://img.shields.io/badge/NextAuth.js-000000?style=for-the-badge&logo=nextauth&logoColor=white)](https://next-auth.js.org/)

FlickMate is a modern, feature-rich movie discovery and community platform built with Next.js, TypeScript, and Prisma. Discover trending movies, participate in discussions, vote in polls, and connect with other movie enthusiasts.

## 🌟 Features

### Core Features
- 🎬 **Discover Movies**: Browse trending, popular, and upcoming movies
- 🔍 **Advanced Search**: Find movies by title, genre, release year, and more
- 💬 **Community Discussions**: Engage with other users in movie discussions
- 📊 **Polls & Voting**: Create and participate in movie-related polls
- 📝 **Reviews & Ratings**: Write detailed reviews and rate movies
- 📺 **TV Shows**: Discover and track TV series alongside movies
- 👥 **User Profiles**: Customize your profile and track your activity
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices

### AI-Powered Features
- 🤖 **AI Quiz Generation**: Create intelligent quizzes about movies and actors using Gemini AI
- 🎯 **Smart Recommendations**: Get personalized movie suggestions
- � **Knowledge Testing**: Test your movie knowledge with AI-generated questions

### Gamification & Community
- 🏆 **Achievement System**: Earn badges for various activities and milestones
- 🌟 **Points & Leaderboard**: Gain points for participation and climb the leaderboard
- 🎖️ **Badge Categories**: Reviewer, Social, Discovery, Streak, and Special badges
- 📈 **Progress Tracking**: Monitor your community contributions and growth

## 🚀 Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MongoDB with Prisma ORM
- **Authentication**: NextAuth.js with Google OAuth
- **AI Integration**: Google Gemini AI for quiz generation and recommendations
- **UI Components**: Shadcn/ui with custom components
- **Animations**: Framer Motion for smooth interactions
- **Data Fetching**: Native fetch with proper error handling
- **Styling**: Tailwind CSS with custom design system
- **Deployment**: Vercel with automatic deployments
- **Development Tools**: ESLint, TypeScript, Prisma Studio

## 🛠️ Prerequisites

- Node.js 18.0.0 or later
- npm, yarn, or pnpm
- MongoDB database (local or cloud)
- **Required API Keys**:
  - TMDB API key (for movie data)
  - OMDB API key (for TV series data) 
  - Google Gemini AI API key (for quiz generation and recommendations)
  - Google OAuth credentials (for authentication)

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
   # Database
   DATABASE_URL="mongodb://localhost:27017/flickmate"
   # or for MongoDB Atlas:
   # DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/flickmate"

   # Authentication
   NEXTAUTH_SECRET=your_nextauth_secret_here
   NEXTAUTH_URL=http://localhost:3000
   GOOGLE_CLIENT_ID=your_google_oauth_client_id
   GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret

   # APIs
   TMDB_API_KEY=your_tmdb_api_key
   OMDB_API_KEY=your_omdb_api_key  
   GEMINI_API_KEY=your_google_gemini_api_key
   ```

4. **Set up the database**

   Use a MongoDB replica set for transactional updates. For existing environments, review the [redesign checklist](docs/redesign.md) and inspect the proposed index changes in staging first.
   ```bash
   npx prisma validate
   npx prisma db push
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
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/          # Authentication endpoints
│   │   ├── badges/        # Badge system APIs
│   │   ├── quiz/          # AI quiz functionality
│   │   ├── movies/        # Movie data APIs
│   │   └── user/          # User management
│   ├── community/         # Community pages
│   ├── movies/            # Movie discovery
│   ├── profile/           # User profiles
│   └── ...
├── components/            # Reusable UI components
│   ├── ui/               # Shadcn/ui base components
│   ├── quiz-*.tsx        # Quiz-related components
│   ├── badge-*.tsx       # Badge system components
│   └── ...
├── lib/                   # Utility functions
│   ├── auth.ts           # Authentication configuration
│   ├── prisma.ts         # Database connection
│   ├── gemini.ts         # AI service integration
│   ├── badges.ts         # Badge system logic
│   └── ...
├── prisma/                # Database schema and migrations
├── public/                # Static assets
└── hooks/                 # Custom React hooks
```

## 🔧 Available Scripts

- `npm run dev` - Start the development server
- `npm run build` - Build the application for production  
- `npm start` - Start the production server
- `npm run lint` - Run ESLint for code quality
- `npx prisma studio` - Open Prisma Studio database GUI
- `npx prisma generate` - Generate Prisma client
- `npx prisma db push` - Push schema changes to database

## 🎮 Key Features Walkthrough

### AI Quiz System
1. Navigate to the Community page
2. Click "Create Quiz" in the quiz section
3. Enter a movie name or actor name
4. AI generates 10 intelligent questions automatically
5. Share with the community and earn points for correct answers

### Badge & Achievement System  
- Earn badges for various activities (reviews, quizzes, discussions)
- Track progress towards new badges
- Climb the leaderboard with points from participation
- Special badges for streaks and milestones

### Community Features
- Create and participate in discussions
- Vote in movie polls
- Write detailed movie reviews
- Rate movies and TV shows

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
