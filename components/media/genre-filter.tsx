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
        className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors duration-200 btn-touch ${
          selected === null
            ? 'bg-flickmate-red border-flickmate-red text-white'
            : 'bg-flickmate-secondary border-flickmate text-flickmate-secondary hover:text-flickmate hover:border-flickmate-strong'
        }`}
      >
        All
      </button>
      {genres.map((genre) => (
        <button
          key={genre.id}
          type="button"
          onClick={() => onSelect(genre.id)}
          className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors duration-200 btn-touch ${
            selected === genre.id
              ? 'bg-flickmate-red border-flickmate-red text-white'
              : 'bg-flickmate-secondary border-flickmate text-flickmate-secondary hover:text-flickmate hover:border-flickmate-strong'
          }`}
        >
          {genre.name}
        </button>
      ))}
    </div>
  )
}
