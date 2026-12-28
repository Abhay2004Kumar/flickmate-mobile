import { notFound } from 'next/navigation'
import { QuizInterface } from '@/components/quiz-interface'

interface QuizPageProps {
  params: Promise<{
    id: string
  }>
}

async function getQuiz(id: string) {
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL}/api/quiz/${id}`, {
      cache: 'no-store'
    })
    
    if (!response.ok) {
      return null
    }
    
    const data = await response.json()
    return data.quiz
  } catch (error) {
    console.error('Failed to fetch quiz:', error)
    return null
  }
}

export default async function QuizPage({ params }: QuizPageProps) {
  const { id } = await params
  const quiz = await getQuiz(id)

  if (!quiz) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-flickmate p-4 pt-20">
      <QuizInterface quiz={quiz} />
    </div>
  )
}

export async function generateMetadata({ params }: QuizPageProps) {
  const { id } = await params
  const quiz = await getQuiz(id)
  
  if (!quiz) {
    return {
      title: 'Quiz Not Found - FlickMate',
    }
  }

  return {
    title: `${quiz.title} - FlickMate Quiz`,
    description: quiz.description || `Take the ${quiz.title} quiz and test your knowledge!`,
  }
}