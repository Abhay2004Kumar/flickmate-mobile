import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')
export async function structured(prompt: string): Promise<unknown> {
  if (!process.env.GEMINI_API_KEY) return null
  try {
    const model = genAI.getGenerativeModel(
      {
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        generationConfig: { responseMimeType: 'application/json', temperature: 0.15 },
      },
      { timeout: 7000 },
    )
    const result = await model.generateContent(prompt)
    return JSON.parse(result.response.text())
  } catch {
    return null
  }
}
export class GeminiRecommendationService {
  private model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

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

      const validMoods = [
        'happy',
        'sad',
        'excited',
        'relaxed',
        'adventurous',
        'romantic',
        'thrilled',
        'nostalgic',
        'curious',
      ]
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
      return response.text().trim().split('\n')[0].slice(0, 120)
    } catch (error) {
      console.error('Smart search error:', error)
      return naturalLanguageQuery // Fallback to original query
    }
  }

  async generateQuiz(topic: string, type: 'movie' | 'actor'): Promise<QuizQuestion[]> {
    try {
      const prompt = this.buildQuizPrompt(topic, type)

      const result = await this.model.generateContent(prompt)
      const response = await result.response
      let text = response.text()

      // Clean the response - remove markdown code blocks and extra text
      text = text
        .replace(/```json\s*/gi, '')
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
        const jsonMatch = text.match(/{[\s\S]*}/)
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
      ${
        type === 'movie'
          ? '- Plot details and storyline\n- Cast and characters\n- Director and crew\n- Production facts\n- Awards and accolades\n- Release information\n- Trivia and behind-the-scenes facts'
          : '- Filmography and notable roles\n- Career milestones\n- Personal background\n- Awards and nominations\n- Collaborations with directors/actors\n- Iconic characters played\n- Career timeline and evolution'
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
      .filter(
        (q: RawQuizQuestion): q is QuizQuestion =>
          typeof q.question === 'string' &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          typeof q.correctAnswer === 'number' &&
          q.correctAnswer >= 0 &&
          q.correctAnswer <= 3 &&
          typeof q.difficulty === 'string' &&
          (q.difficulty === 'easy' || q.difficulty === 'medium' || q.difficulty === 'hard') &&
          typeof q.explanation === 'string',
      )
      .map((q: QuizQuestion) => ({
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        difficulty: q.difficulty,
        explanation: q.explanation,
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
