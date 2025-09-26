'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  Sparkles, 
  Brain, 
  Search, 
  Wand2,
  Lightbulb,
  Zap
} from 'lucide-react'

interface SmartSearchSuggestion {
  query: string
  explanation: string
  category: string
}

interface SmartSearchProps {
  onSearch: (query: string) => void
  currentQuery: string
}

const smartSuggestions: SmartSearchSuggestion[] = [
  {
    query: "movies like Inception but easier to follow",
    explanation: "Mind-bending films with clearer narratives",
    category: "Similar but Different"
  },
  {
    query: "feel-good comedies for a bad day",
    explanation: "Uplifting movies to boost your mood",
    category: "Mood-based"
  },
  {
    query: "sci-fi without too much violence",
    explanation: "Thoughtful science fiction films",
    category: "Genre + Preference"
  },
  {
    query: "movies that won Oscars but aren't boring",
    explanation: "Award winners that are actually entertaining",
    category: "Quality + Entertainment"
  },
  {
    query: "something like Netflix's Stranger Things",
    explanation: "Shows with similar 80s nostalgia and supernatural elements",
    category: "Similar Content"
  },
  {
    query: "romantic movies that guys actually enjoy",
    explanation: "Romance films with broader appeal",
    category: "Audience-specific"
  }
]

export default function SmartSearchWidget({ onSearch, currentQuery }: SmartSearchProps) {
  const [naturalQuery, setNaturalQuery] = useState(currentQuery || '')
  const [aiQuery, setAiQuery] = useState('')
  const [loading, setLoading] = useState(false)

  const convertToSmartQuery = async () => {
    if (!naturalQuery.trim()) return

    setLoading(true)
    try {
      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          specificRequest: naturalQuery,
          convertToSearchQuery: true
        })
      })

      const data = await response.json()
      
      if (data.success && data.data.searchQuery) {
        setAiQuery(data.data.searchQuery)
        onSearch(data.data.searchQuery)
      }
    } catch (error) {
      console.error('Failed to convert query:', error)
      // Fallback to original query
      onSearch(naturalQuery)
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestionClick = (suggestion: SmartSearchSuggestion) => {
    setNaturalQuery(suggestion.query)
    onSearch(suggestion.query)
  }

  return (
    <Card className="bg-gradient-to-r from-purple-900/50 to-pink-900/50 border-purple-500/30 backdrop-blur-sm mb-6">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="w-5 h-5 text-purple-300" />
          <h3 className="text-lg font-semibold text-white">Smart Search</h3>
          <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">
            AI-Powered
          </Badge>
        </div>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Describe what you want to watch in natural language..."
              value={naturalQuery}
              onChange={(e) => setNaturalQuery(e.target.value)}
              className="bg-black/20 border-white/20 text-white placeholder:text-gray-400"
              onKeyPress={(e) => e.key === 'Enter' && convertToSmartQuery()}
            />
            <Button 
              onClick={convertToSmartQuery} 
              disabled={!naturalQuery.trim() || loading}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shrink-0"
            >
              {loading ? (
                <Sparkles className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
            </Button>
          </div>

          {aiQuery && (
            <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-green-400" />
                <span className="text-sm text-green-300 font-medium">AI Converted Query:</span>
              </div>
              <p className="text-white text-sm">{aiQuery}</p>
            </div>
          )}

          <div>
            <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Try these smart searches:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {smartSuggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="text-left p-3 rounded-lg bg-black/20 hover:bg-black/40 border border-white/10 hover:border-purple-500/30 transition-all duration-200 group"
                >
                  <div className="flex items-start gap-2">
                    <Search className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-white text-sm font-medium group-hover:text-purple-300 transition-colors">
                        &quot;{suggestion.query}&quot;
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {suggestion.explanation}
                      </p>
                      <Badge variant="outline" className="mt-2 text-xs border-purple-500/30 text-purple-300">
                        {suggestion.category}
                      </Badge>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}