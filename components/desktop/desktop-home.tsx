'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageShell } from '@/components/layout/page-shell'
import { HeroCarousel } from '@/components/media/hero-carousel'
import { ContentRow } from '@/components/media/content-row'
import { FadeIn, StaggerGroup, StaggerItem } from '@/components/ui/fade-in'
import { useTrending } from '@/hooks/use-trending'
import { useWatchlist } from '@/hooks/use-watchlist'
import { useHydratedWatchedIds } from '@/hooks/use-watched-store'
import { Search, Users, Star, Tv } from 'lucide-react'

export function DesktopHome() {
  const { status } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')

  const { data: trending = [], isLoading: trendingLoading } = useTrending('all', 'week')
  const { data: watchlist = [] } = useWatchlist()
  const { ids: watchedIds, ready: watchedReady } = useHydratedWatchedIds()

  const heroItems = trending.filter((item) => item.backdropUrl).slice(0, 5)
  const continueWatching = watchedReady
    ? watchlist.filter((item) => !watchedIds.has(`${item.mediaType}:${item.id}`))
    : watchlist

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <div className="bg-flickmate">
      <PageShell className="py-4! sm:py-6!">
        {trendingLoading ? (
          <div className="w-full aspect-[16/8] rounded-xl bg-flickmate-tertiary animate-pulse" />
        ) : (
          <HeroCarousel items={heroItems} />
        )}
      </PageShell>

      {/* Search + tagline */}
      <section className="relative overflow-hidden">
        <PageShell className="py-8! sm:py-12! text-center">
          <FadeIn className="max-w-3xl mx-auto">
            <p className="text-base sm:text-lg text-flickmate-secondary mb-6">
              AI-powered recommendations, social features, and a community-driven experience for movie and TV
              enthusiasts.
            </p>
            <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
              <div className="relative group">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-flickmate-muted group-focus-within:text-flickmate-red w-5 h-5 transition-colors duration-200 z-10" />
                <Input
                  type="text"
                  placeholder="Search movies, TV shows, actors..."
                  value={searchQuery}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-5 py-5 text-base bg-flickmate-tertiary border-flickmate text-flickmate placeholder:text-flickmate-muted focus:border-flickmate-red rounded-lg w-full relative z-10"
                />
              </div>
            </form>
          </FadeIn>
        </PageShell>
      </section>

      <PageShell className="pt-0! flex flex-col gap-12 sm:gap-16">
        <FadeIn>
          <ContentRow title="Trending This Week" items={trending} loading={trendingLoading} viewAllHref="/discover" />
        </FadeIn>

        {status === 'authenticated' && continueWatching.length > 0 && (
          <FadeIn delay={0.05}>
            <ContentRow title="Continue Watching" items={continueWatching} viewAllHref="/watchlist" />
          </FadeIn>
        )}
      </PageShell>

      {/* Features Grid */}
      <section className="py-16 sm:py-20 bg-flickmate-secondary mt-12 sm:mt-16">
        <PageShell className="py-0!">
          <FadeIn className="text-center mb-12">
            <h2 className="text-section-title text-flickmate mb-4">Why Choose FlickMate?</h2>
            <p className="text-lg text-flickmate-secondary max-w-2xl mx-auto">
              Experience the future of movie and TV show discovery with our cutting-edge features
            </p>
          </FadeIn>

          <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <StaggerItem key={index}>
                <Card className="group card-flickmate hover:bg-flickmate-tertiary transition-all duration-300 h-full">
                  <CardHeader className="pb-4">
                    <div className="w-12 h-12 bg-flickmate-red rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300">
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="text-flickmate text-lg font-bold">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-flickmate-secondary text-sm leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </PageShell>
      </section>
    </div>
  )
}

const features = [
  {
    icon: Search,
    title: 'AI-Powered Discovery',
    description: 'Get personalized recommendations based on your mood, time of day, and viewing history using advanced AI.',
  },
  {
    icon: Users,
    title: 'Social Community',
    description: 'Connect with fellow movie lovers, share reviews, and discover what your friends are watching.',
  },
  {
    icon: Star,
    title: 'Verified Reviews',
    description: 'Read authentic reviews from verified users and critics with our gamified review system.',
  },
  {
    icon: Tv,
    title: 'Comprehensive Database',
    description: 'Explore movies, TV shows and web series in one place.',
  },
]
