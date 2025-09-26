"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { Smile, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  children?: React.ReactNode;
}

const emojiCategories = {
  reactions: {
    name: 'Reactions',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
      '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩',
      '😘', '😗', '☺️', '😚', '😙', '🥲', '😋', '😛',
      '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔',
      '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄',
      '😬', '🤥', '😔', '😪', '🤤', '😴', '😷', '🤒',
      '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵',
      '🤯', '🤠', '🥳', '😎', '🤓', '🧐'
    ]
  },
  entertainment: {
    name: 'Entertainment',
    emojis: [
      '🎬', '🎭', '🎪', '🎨', '🎤', '🎧', '🎼', '🎵',
      '🎶', '🎹', '🥁', '🎷', '🎺', '🎸', '🪕', '🎻',
      '🎲', '♠️', '♥️', '♦️', '♣️', '🃏', '🀄', '🎯',
      '🎳', '🎮', '🕹️', '🎰', '📽️', '📺', '📻', '📢',
      '⭐', '🌟', '💫', '✨', '🎉', '🎊', '🎈', '🎁',
      '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️'
    ]
  },
  emotions: {
    name: 'Emotions',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
      '🤎', '💔', '❤️‍🔥', '❤️‍🩹', '💕', '💞', '💓', '💗',
      '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️',
      '☸️', '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎',
      '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏',
      '♐', '♑', '♒', '♓', '🆔', '⚛️'
    ]
  },
  symbols: {
    name: 'Symbols',
    emojis: [
      '👍', '👎', '👌', '🤌', '🤏', '✌️', '🤞', '🤟',
      '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️',
      '👋', '🤚', '🖐️', '✋', '🖖', '👏', '🙌', '🤲',
      '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦿',
      '🦵', '🦶', '👂', '🦻', '👃', '🧠', '🫀', '🫁',
      '🦷', '🦴', '👀', '👁️', '👅', '👄'
    ]
  }
};

const popularEmojis = [
  '🎬', '⭐', '🍿', '🔥', '💯', '😍', '🤩', '😱', 
  '😭', '😂', '', '❤️', '👍', '👎', '�', '�'
];

export function EmojiPicker({ onEmojiSelect, children }: EmojiPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('popular');

  const handleEmojiClick = (emoji: string) => {
    onEmojiSelect(emoji);
  };

  const filterEmojis = (emojis: string[]) => {
    if (!searchQuery) return emojis;
    // For simplicity, we're not doing complex emoji name matching
    // In a production app, you'd want to have emoji names/keywords to search
    return emojis;
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        {children || (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-slate-400 hover:text-purple-300 p-2"
          >
            <Smile className="w-4 h-4" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 bg-slate-800 border-slate-700" align="start">
        <div className="p-3 border-b border-slate-700">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search emojis..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 bg-slate-900 border-slate-600 text-slate-200 placeholder-slate-500"
            />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-slate-900/50 p-1 mx-3 mt-2">
            <TabsTrigger 
              value="popular" 
              className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white"
            >
              Popular
            </TabsTrigger>
            <TabsTrigger 
              value="reactions"
              className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white"
            >
              Faces
            </TabsTrigger>
            <TabsTrigger 
              value="entertainment"
              className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white"
            >
              Fun
            </TabsTrigger>
            <TabsTrigger 
              value="emotions"
              className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white"
            >
              Hearts
            </TabsTrigger>
            <TabsTrigger 
              value="symbols"
              className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white"
            >
              Hands
            </TabsTrigger>
          </TabsList>

          <div className="p-3 max-h-64 overflow-y-auto">
            <TabsContent value="popular" className="mt-0">
              <div className="grid grid-cols-8 gap-2">
                {filterEmojis(popularEmojis).map((emoji, index) => (
                  <button
                    key={index}
                    onClick={() => handleEmojiClick(emoji)}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-slate-700 transition-colors text-lg"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </TabsContent>

            {Object.entries(emojiCategories).map(([key, category]) => (
              <TabsContent key={key} value={key} className="mt-0">
                <div className="grid grid-cols-8 gap-2">
                  {filterEmojis(category.emojis).map((emoji, index) => (
                    <button
                      key={index}
                      onClick={() => handleEmojiClick(emoji)}
                      className="w-8 h-8 flex items-center justify-center rounded hover:bg-slate-700 transition-colors text-lg"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </PopoverContent>
    </Popover>
  );
}