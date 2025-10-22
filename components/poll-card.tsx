'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Share2, Calendar, Users, Check, MoreVertical, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface Poll {
  id: string
  question: string
  description?: string
  userId: string
  movieId?: string
  tvShowId?: string
  endsAt?: string
  createdAt: string
  multipleChoice?: boolean
  user: {
    id: string
    name?: string
    username?: string
    image?: string
  }
  options: string[]
  votes?: Array<{
    optionIndex: number
    userId: string
  }>
}

interface PollCardProps {
  poll: Poll
  onVote?: (updatedPoll?: Poll) => void
  onDelete?: (pollId: string) => void
}

export function PollCard({ poll, onVote, onDelete }: PollCardProps) {
  const { data: session } = useSession()
  const [voting, setVoting] = useState(false)
  const [selectedOptions, setSelectedOptions] = useState<number[]>([])
  const [hasVoted, setHasVoted] = useState(false)
  const [voteResults, setVoteResults] = useState<Record<number, number>>({})

  useEffect(() => {
    // Check if user has already voted
    if (session?.user?.id) {
      const userVotes = poll.votes?.filter(v => v.userId === session.user.id) || []
      setHasVoted(userVotes.length > 0)
      setSelectedOptions(userVotes.map(v => v.optionIndex))
    }

    // Calculate vote counts for each option
    const results: Record<number, number> = {}
    poll.options.forEach((_, index) => {
      results[index] = poll.votes?.filter(v => v.optionIndex === index).length || 0
    })
    setVoteResults(results)
  }, [poll.votes, poll.options, session?.user?.id])

  const totalVotes = Object.values(voteResults).reduce((sum, count) => sum + count, 0)

  const handleVote = async () => {
    if (!session?.user?.id) {
      toast.error('Please sign in to vote')
      return
    }

    if (selectedOptions.length === 0) {
      toast.error('Please select an option')
      return
    }

    setVoting(true)

    try {
      const promises = selectedOptions.map(optionIndex =>
        fetch('/api/polls/vote', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            pollId: poll.id,
            optionIndex
          })
        })
      )

      const responses = await Promise.all(promises)
      const results = await Promise.all(responses.map(r => r.json()))

      if (results.every(r => r.success)) {
        toast.success('Vote recorded successfully!')
        setHasVoted(true)
        
        // Fetch updated poll data to get latest vote counts
        const pollResponse = await fetch(`/api/polls/${poll.id}`)
        if (pollResponse.ok) {
          const pollData = await pollResponse.json()
          if (pollData.success) {
            onVote?.(pollData.data)
            return
          }
        }
        
        onVote?.()
      } else {
        const error = results.find(r => !r.success)?.error || 'Failed to record vote'
        toast.error(error)
      }
    } catch (error) {
      console.error('Error voting:', error)
      toast.error('Failed to record vote')
    } finally {
      setVoting(false)
    }
  }

  const handleOptionSelect = (optionIndex: number, checked?: boolean) => {
    if (poll.multipleChoice) {
      if (checked) {
        setSelectedOptions([...selectedOptions, optionIndex])
      } else {
        setSelectedOptions(selectedOptions.filter(i => i !== optionIndex))
      }
    } else {
      setSelectedOptions([optionIndex])
    }
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  const isExpired = poll.endsAt ? new Date(poll.endsAt) < new Date() : false
  const canVote = session?.user?.id && !hasVoted && !isExpired

  return (
    <Card className="card-flickmate">
      <CardContent className="p-6">
        {/* Poll Header */}
        <div className="flex items-center space-x-3 mb-4">
          <Avatar className="w-10 h-10">
            <AvatarImage src={poll.user.image || ''} />
            <AvatarFallback className="text-sm">
              {(poll.user.name || poll.user.username || 'U')[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="font-medium text-white">
                  {poll.user.username || poll.user.name || 'Anonymous'}
                </span>
                {poll.multipleChoice && (
                  <Badge variant="outline" className="border-flickmate-red/30 text-flickmate-red">
                    Multiple Choice
                  </Badge>
                )}
                {isExpired && (
                  <Badge variant="outline" className="border-flickmate-red/30 text-flickmate-red">
                    Ended
                  </Badge>
                )}
              </div>
              {session?.user?.id === poll.userId && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-flickmate-secondary hover:text-white">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-flickmate border-flickmate-secondary/20">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <DropdownMenuItem 
                          onSelect={(e) => e.preventDefault()}
                          className="text-flickmate-red hover:text-flickmate-red-hover hover:bg-flickmate-red/10 cursor-pointer"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Poll
                        </DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-flickmate border-flickmate-secondary/20">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-white">Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription className="text-flickmate-secondary">
                            This action cannot be undone. This will permanently delete your poll
                            and all associated votes.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="bg-flickmate-secondary border-flickmate-secondary/30 text-flickmate-secondary hover:bg-flickmate-secondary/20">
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => onDelete?.(poll.id)}
                            className="bg-flickmate-red hover:bg-flickmate-red-hover text-white"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <div className="text-sm text-flickmate-secondary">
              {formatTimeAgo(poll.createdAt)}
              {poll.endsAt && !isExpired && (
                <span className="ml-2">
                  • Ends {formatTimeAgo(poll.endsAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Question */}
        <h3 className="text-lg font-semibold text-white mb-4">
          {poll.question}
        </h3>

        {/* Options */}
        <div className="space-y-3 mb-4">
          {poll.multipleChoice ? (
            <div className="space-y-2">
              {poll.options.map((option, index) => (
                <div key={index} className="relative">
                  <div className={`bg-flickmate-secondary/10 border rounded-lg p-3 transition-all duration-200 ${
                    canVote 
                      ? 'border-flickmate-secondary/20 hover:bg-flickmate-secondary/5 cursor-pointer' 
                      : 'border-flickmate-secondary/20'
                  } ${selectedOptions.includes(index) ? 'bg-flickmate-red/20 border-flickmate-red/40' : ''}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1">
                        {canVote && (
                          <Checkbox
                            id={`option-${index}`}
                            checked={selectedOptions.includes(index)}
                            onCheckedChange={(checked) => handleOptionSelect(index, checked as boolean)}
                            className="border-flickmate-red data-[state=checked]:bg-flickmate-red"
                          />
                        )}
                        <Label 
                          htmlFor={`option-${index}`} 
                          className={`text-white flex-1 ${canVote ? 'cursor-pointer' : ''}`}
                        >
                          {option}
                        </Label>
                        {hasVoted && selectedOptions.includes(index) && (
                          <Check className="w-4 h-4 text-flickmate-red" />
                        )}
                      </div>
                      <div className="text-sm text-flickmate-secondary ml-4">
                        {voteResults[index] || 0} votes
                      </div>
                    </div>
                    
                    {/* Results Bar */}
                    {(hasVoted || isExpired) && totalVotes > 0 && (
                      <div className="mt-2">
                        <Progress 
                          value={(voteResults[index] || 0) / totalVotes * 100} 
                          className="h-2 bg-black/20"
                        />
                        <div className="text-xs text-flickmate-secondary mt-1">
                          {Math.round((voteResults[index] || 0) / totalVotes * 100)}%
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <RadioGroup 
              value={selectedOptions[0]?.toString() || ''} 
              onValueChange={(value) => handleOptionSelect(parseInt(value))}
              disabled={!canVote}
            >
              {poll.options.map((option, index) => (
                <div key={index} className="relative">
                  <div className={`bg-flickmate-secondary/10 border rounded-lg p-3 transition-all duration-200 ${
                    canVote 
                      ? 'border-flickmate-secondary/20 hover:bg-flickmate-secondary/5' 
                      : 'border-flickmate-secondary/20'
                  } ${selectedOptions.includes(index) ? 'bg-flickmate-red/20 border-flickmate-red/40' : ''}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1">
                        {canVote && (
                          <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                        )}
                        <Label 
                          htmlFor={`option-${index}`} 
                          className={`text-white flex-1 ${canVote ? 'cursor-pointer' : ''}`}
                        >
                          {option}
                        </Label>
                        {hasVoted && selectedOptions.includes(index) && (
                          <Check className="w-4 h-4 text-flickmate-red" />
                        )}
                      </div>
                      <div className="text-sm text-flickmate-secondary ml-4">
                        {voteResults[index] || 0} votes
                      </div>
                    </div>
                    
                    {/* Results Bar */}
                    {(hasVoted || isExpired) && totalVotes > 0 && (
                      <div className="mt-2">
                        <Progress 
                          value={(voteResults[index] || 0) / totalVotes * 100} 
                          className="h-2 bg-black/20"
                        />
                        <div className="text-xs text-flickmate-secondary mt-1">
                          {Math.round((voteResults[index] || 0) / totalVotes * 100)}%
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </RadioGroup>
          )}
        </div>

        {/* Vote Button */}
        {canVote && (
          <div className="mb-4">
            <Button
              onClick={handleVote}
              disabled={voting || selectedOptions.length === 0}
              className="w-full btn-flickmate-primary"
            >
              {voting ? 'Voting...' : 'Submit Vote'}
            </Button>
          </div>
        )}

        {/* Poll Footer */}
                <div className="flex items-center justify-between text-sm text-flickmate-secondary border-t border-flickmate-secondary/20 pt-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Users className="w-4 h-4" />
              <span>{totalVotes} total votes</span>
            </div>
            {poll.endsAt && (
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>
                  {isExpired ? 'Ended' : 'Ends'} {formatTimeAgo(poll.endsAt)}
                </span>
              </div>
            )}
          </div>
          <Button variant="ghost" size="sm" className="text-flickmate-secondary hover:text-white">
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
