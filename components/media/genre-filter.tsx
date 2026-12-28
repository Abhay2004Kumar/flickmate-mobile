'use client'

import type { Genre } from '@/lib/genres'

interface GenreFilterProps {
  genres: Genre[]
  selected: number | null
  onSelect: (id: number | null) => void
}

export function GenreFilter({ genres, selected, onSelect }: GenreFilterProps) {
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1" role="group" aria-label="Filter by genre">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className="chip shrink-0"
        aria-pressed={selected === null}
      >
        All
      </button>
      {genres.map((genre) => (
        <button
          key={genre.id}
          type="button"
          onClick={() => onSelect(genre.id)}
          className="chip shrink-0"
          aria-pressed={selected === genre.id}
        >
          {genre.name}
        </button>
      ))}
    </div>
  )
}
