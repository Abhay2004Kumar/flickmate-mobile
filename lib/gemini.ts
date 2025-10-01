import { GoogleGenerativeAI } from '@google/generative-ai'

if (!process.env.GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY is not defined in environment variables')
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

export interface MovieRecommendation {
  title: string
  year?: number
  genre?: string
  reason: string
  confidence: number
  mood?: string
}

export interface RecommendationRequest {
  userPreferences?: {
    favoriteGenres?: string[]
    dislikedGenres?: string[]
    preferredDecades?: string[]
    favoriteActors?: string[]
    favoriteDirectors?: string[]
    languagePreference?: string[]
  }
  watchHistory?: {
    likedMovies?: string[]
    dislikedMovies?: string[]
    recentlyWatched?: string[]
  }
  currentMood?: 'happy' | 'sad' | 'excited' | 'relaxed' | 'adventurous' | 'romantic' | 'thrilled' | 'nostalgic' | 'curious'
  contextualInfo?: {
    timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'late-night'
    dayOfWeek?: 'weekday' | 'weekend'
    season?: 'spring' | 'summer' | 'fall' | 'winter'
    watchingAlone?: boolean
    duration?: 'short' | 'medium' | 'long' // < 90min, 90-150min, > 150min
  }
  specificRequest?: string // User's natural language request
  convertToSearchQuery?: boolean // Flag to convert natural language to search query
}

export class GeminiRecommendationService {
  private model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

  async generateRecommendations(request: RecommendationRequest): Promise<MovieRecommendation[]> {
    try {
      const prompt = this.buildPrompt(request)
      
      const result = await this.model.generateContent(prompt)
      const response = await result.response
      const text = response.text()
      
      return this.parseRecommendations(text)
    } catch (error) {
      console.error('Gemini API error:', error)
      throw new Error('Failed to generate AI recommendations')
    }
  }

  async analyzeUserMood(userInput: string): Promise<string> {
    try {
      const prompt = `
        Analyze the following user input and determine their current mood for movie/TV show recommendations.
        
        User input: "${userInput}"
        
        Return one of these moods: happy, sad, excited, relaxed, adventurous, romantic, thrilled, nostalgic, curious
        
        Only respond with the mood word, nothing else.
      `
      
      const result = await this.model.generateContent(prompt)
      const response = await result.response
      const mood = response.text().trim().toLowerCase()
      
      const validMoods = ['happy', 'sad', 'excited', 'relaxed', 'adventurous', 'romantic', 'thrilled', 'nostalgic', 'curious']
      return validMoods.includes(mood) ? mood : 'relaxed'
    } catch (error) {
      console.error('Mood analysis error:', error)
      return 'relaxed' // Default mood
    }
  }

  async generateSmartSearchQuery(naturalLanguageQuery: string): Promise<string> {
    try {
      const prompt = `
        Convert this natural language movie/TV search request into effective search keywords:
        
        User Request: "${naturalLanguageQuery}"
        
        Guidelines:
        - Extract key themes, genres, moods, and descriptors
        - Convert subjective terms to searchable keywords
        - Include relevant movie/TV terminology
        - Keep it concise but comprehensive
        - Focus on discoverable content attributes
        
        Examples:
        "movies like Inception but easier to follow" → "mind bending sci-fi thriller Christopher Nolan style accessible"
        "feel-good comedies for a bad day" → "uplifting comedy heartwarming feel good mood booster"
        "something cozy for a rainy evening" → "cozy comfort movie warm atmospheric indie drama"
        
        Return only the optimized search query as a single line, nothing else.
      `
      
      const result = await this.model.generateContent(prompt)
      const response = await result.response
      return response.text().trim()
    } catch (error) {
      console.error('Smart search error:', error)
      return naturalLanguageQuery // Fallback to original query
    }
  }

  private buildPrompt(request: RecommendationRequest): string {
    let prompt = `
      You are an expert movie and TV show recommendation engine. Generate 8 personalized recommendations based on the following user profile and context.
      
      IMPORTANT INSTRUCTIONS:
      1. Return ONLY a valid JSON array of recommendations
      2. Each recommendation must have: title, year, genre, reason, confidence (0-100), mood
      3. Focus on lesser-known gems alongside popular titles
      4. Provide diverse recommendations across different subgenres
      5. Give detailed, personalized reasons for each recommendation
      
      USER PROFILE:
    `

    if (request.userPreferences) {
      prompt += `\nPreferences:
      - Favorite genres: ${request.userPreferences.favoriteGenres?.join(', ') || 'None specified'}
      - Disliked genres: ${request.userPreferences.dislikedGenres?.join(', ') || 'None specified'}
      - Preferred eras: ${request.userPreferences.preferredDecades?.join(', ') || 'Any'}
      - Favorite actors: ${request.userPreferences.favoriteActors?.join(', ') || 'None specified'}
      - Favorite directors: ${request.userPreferences.favoriteDirectors?.join(', ') || 'None specified'}
      - Language preferences: ${request.userPreferences.languagePreference?.join(', ') || 'English'}`
    }

    if (request.watchHistory) {
      prompt += `\nWatch History:
      - Recently liked: ${request.watchHistory.likedMovies?.join(', ') || 'None'}
      - Recently disliked: ${request.watchHistory.dislikedMovies?.join(', ') || 'None'}
      - Recently watched: ${request.watchHistory.recentlyWatched?.join(', ') || 'None'}`
    }

    if (request.currentMood) {
      prompt += `\nCurrent mood: ${request.currentMood}`
    }

    if (request.contextualInfo) {
      prompt += `\nContext:
      - Time: ${request.contextualInfo.timeOfDay || 'Not specified'}
      - Day: ${request.contextualInfo.dayOfWeek || 'Not specified'}
      - Season: ${request.contextualInfo.season || 'Not specified'}
      - Watching alone: ${request.contextualInfo.watchingAlone ? 'Yes' : 'No'}
      - Preferred duration: ${request.contextualInfo.duration || 'Any'}`
    }

    if (request.specificRequest) {
      prompt += `\nSpecific request: "${request.specificRequest}"`
    }

    prompt += `\n
    RESPONSE FORMAT (JSON array only):
    [
      {
        "title": "Movie/Show Title",
        "year": 2023,
        "genre": "Primary Genre",
        "reason": "Detailed explanation why this fits the user's profile and current context",
        "confidence": 95,
        "mood": "matching_mood"
      }
    ]
    
    Generate exactly 8 recommendations now:`

    return prompt
  }

  private parseRecommendations(text: string): MovieRecommendation[] {
    try {
      // Clean the response to extract just the JSON array
      const jsonMatch = text.match(/\[[\s\S]*\]/)
      if (!jsonMatch) {
        throw new Error('No JSON array found in response')
      }
      
      const recommendations = JSON.parse(jsonMatch[0])
      
      // Validate and clean the recommendations
      return recommendations
        .filter((rec: Partial<MovieRecommendation>) => rec.title && rec.reason)
        .slice(0, 8) // Ensure max 8 recommendations
        .map((rec: Partial<MovieRecommendation>) => ({
          title: rec.title,
          year: rec.year || undefined,
          genre: rec.genre || 'Unknown',
          reason: rec.reason,
          confidence: Math.max(0, Math.min(100, rec.confidence || 75)),
          mood: rec.mood || 'relaxed'
        }))
    } catch (error) {
      console.error('Failed to parse recommendations:', error)
      // Return fallback recommendations
      return this.getFallbackRecommendations()
    }
  }

  private getFallbackRecommendations(): MovieRecommendation[] {
    return [
      {
        title: "The Grand Budapest Hotel",
        year: 2014,
        genre: "Comedy-Drama",
        reason: "A visually stunning and whimsical film with excellent storytelling and memorable characters.",
        confidence: 85,
        mood: "happy"
      },
      {
        title: "Parasite",
        year: 2019,
        genre: "Thriller",
        reason: "An acclaimed masterpiece that blends social commentary with suspenseful storytelling.",
        confidence: 90,
        mood: "thrilled"
      },
      {
        title: "Studio Ghibli Collection",
        year: 2001,
        genre: "Animation",
        reason: "Beautiful animated films that offer both wonder and emotional depth.",
        confidence: 88,
        mood: "nostalgic"
      },
      {
        title: "The Bear",
        year: 2022,
        genre: "Comedy-Drama",
        reason: "An intense but rewarding series about professional kitchen culture with great character development.",
        confidence: 87,
        mood: "excited"
      }
    ]
  }

  async generateQuiz(topic: string, type: 'movie' | 'actor'): Promise<QuizQuestion[]> {
    try {
      const prompt = this.buildQuizPrompt(topic, type)
      
      const result = await this.model.generateContent(prompt)
      const response = await result.response
      let text = response.text()
      
      // Clean the response - remove markdown code blocks and extra text
      text = text.replace(/```json\s*/gi, '')
                 .replace(/```\s*$/gi, '')
                 .replace(/^[^{]*({[\s\S]*})[^}]*$/gi, '$1')
                 .trim()
      
      try {
        const parsedResponse = JSON.parse(text)
        return this.validateQuizQuestions(parsedResponse.questions || [])
      } catch (parseError) {
        console.error('Quiz parsing error:', parseError)
        console.error('Raw response text (first 500 chars):', text.substring(0, 500))
        
        // Try to extract JSON from the response if it's embedded in other text
        const jsonMatch = text.match(/{[\s\S]*}/);
        if (jsonMatch) {
          try {
            const parsedResponse = JSON.parse(jsonMatch[0])
            return this.validateQuizQuestions(parsedResponse.questions || [])
          } catch (secondParseError) {
            console.error('Second JSON parse attempt failed:', secondParseError)
          }
        }
        
        return []
      }
    } catch (error) {
      console.error('Quiz generation error:', error)
      return []
    }
  }

  private buildQuizPrompt(topic: string, type: 'movie' | 'actor'): string {
    const topicType = type === 'movie' ? 'movie' : 'actor'
    
    return `
      Create a fun and engaging quiz about the ${topicType}: "${topic}".
      
      Generate exactly 10 multiple-choice questions with 4 options each.
      Questions should cover various aspects like:
      ${type === 'movie' ? 
        '- Plot details and storyline\n- Cast and characters\n- Director and crew\n- Production facts\n- Awards and accolades\n- Release information\n- Trivia and behind-the-scenes facts' :
        '- Filmography and notable roles\n- Career milestones\n- Personal background\n- Awards and nominations\n- Collaborations with directors/actors\n- Iconic characters played\n- Career timeline and evolution'
      }
      
      Mix difficulty levels: 3 easy, 4 medium, 3 hard questions.
      
      IMPORTANT: Return ONLY a valid JSON object (no markdown, no code blocks, no extra text).
      Use this exact format:
      {
        "questions": [
          {
            "question": "Question text here?",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correctAnswer": 0,
            "difficulty": "easy|medium|hard",
            "explanation": "Brief explanation of the correct answer"
          }
        ]
      }
      
      Make sure:
      - Questions are accurate and factual
      - Options are plausible but only one is correct
      - correctAnswer is the index (0-3) of the correct option
      - Explanations are brief and informative
      - Questions are engaging and not too obscure
      - Include a good mix of question types
    `
  }

  private validateQuizQuestions(questions: RawQuizQuestion[]): QuizQuestion[] {
    return questions
      .filter((q: RawQuizQuestion): q is QuizQuestion => 
        typeof q.question === 'string' && 
        Array.isArray(q.options) && 
        q.options.length === 4 &&
        typeof q.correctAnswer === 'number' &&
        q.correctAnswer >= 0 && 
        q.correctAnswer <= 3 &&
        typeof q.difficulty === 'string' &&
        (q.difficulty === 'easy' || q.difficulty === 'medium' || q.difficulty === 'hard') &&
        typeof q.explanation === 'string'
      )
      .map((q: QuizQuestion) => ({
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        difficulty: q.difficulty,
        explanation: q.explanation
      }))
      .slice(0, 10) // Ensure maximum 10 questions
  }
}

interface RawQuizQuestion {
  question?: unknown
  options?: unknown
  correctAnswer?: unknown
  difficulty?: unknown
  explanation?: unknown
}

export interface QuizQuestion {
  question: string
  options: string[]
  correctAnswer: number
  difficulty: 'easy' | 'medium' | 'hard'
  explanation: string
}

export const geminiService = new GeminiRecommendationService()