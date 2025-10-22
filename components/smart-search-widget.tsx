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
    <Card className="card-flickmate mb-6">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Brain className="w-5 h-5 text-flickmate-red" />
          <h3 className="text-lg font-semibold text-white">Smart Search</h3>
          <Badge className="bg-flickmate-red/20 text-flickmate-red border-flickmate-red/30">
            AI-Powered
          </Badge>
        </div>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Describe what you want to watch in natural language..."
              value={naturalQuery}
              onChange={(e) => setNaturalQuery(e.target.value)}
              className="input-flickmate"
              onKeyPress={(e) => e.key === 'Enter' && convertToSmartQuery()}
            />
            <Button 
              onClick={convertToSmartQuery} 
              disabled={!naturalQuery.trim() || loading}
              className="btn-flickmate-primary shrink-0"
            >
              {loading ? (
                <Sparkles className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
            </Button>
          </div>

          {aiQuery && (
            <div className="p-3 rounded-lg bg-flickmate-red/10 border border-flickmate-red/20">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-flickmate-red" />
                <span className="text-sm text-flickmate-red font-medium">AI Converted Query:</span>
              </div>
              <p className="text-white text-sm">{aiQuery}</p>
            </div>
          )}

          <div>
            <h4 className="text-sm font-medium text-flickmate-secondary mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Try these smart searches:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {smartSuggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="text-left p-3 rounded-lg bg-flickmate-secondary/10 hover:bg-flickmate-secondary/20 border border-flickmate-secondary/20 hover:border-flickmate-red/30 transition-all duration-200 group"
                >
                  <div className="flex items-start gap-2">
                    <Search className="w-4 h-4 text-flickmate-red mt-0.5 shrink-0" />
                    <div>
                      <p className="text-white text-sm font-medium group-hover:text-flickmate-red transition-colors">
                        &quot;{suggestion.query}&quot;
                      </p>
                      <p className="text-xs text-flickmate-secondary mt-1">
                        {suggestion.explanation}
                      </p>
                      <Badge variant="outline" className="mt-2 text-xs border-flickmate-red/30 text-flickmate-red">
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