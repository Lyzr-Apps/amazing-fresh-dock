'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, X, Moon, Sun, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface Message {
  id: string
  type: 'user' | 'bot'
  content: string
  timestamp: number
  loading?: boolean
  error?: boolean
}

interface AgentResponse {
  response?: string
  confidence?: number
  sources?: string[]
  conversation_context?: string
  metadata?: {
    processing_time?: string
    knowledge_base_used?: boolean
    conversation_history_considered?: boolean
  }
  success?: boolean
}

const AGENT_ID = '69000baa9e4931887e17b599'

export default function ChatApp() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [isDark, setIsDark] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping])

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDark])

  const buildConversationContext = (): string => {
    const relevantMessages = messages
      .filter(m => m.type === 'user' || m.type === 'bot')
      .slice(-6)
      .map(m => `${m.type === 'user' ? 'User' : 'Bot'}: ${m.content}`)
      .join('\n')

    return relevantMessages || 'No previous context'
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue,
      timestamp: Date.now(),
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setError(null)
    setIsLoading(true)
    setIsTyping(true)

    try {
      const conversationContext = buildConversationContext()

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: AGENT_ID,
          conversation_context: conversationContext,
        }),
      })

      const data = await response.json()

      setIsTyping(false)

      if (!response.ok) {
        setError('Failed to get response from agent')
        setMessages(prev => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            type: 'bot',
            content: 'Sorry, I encountered an error processing your request. Please try again.',
            timestamp: Date.now(),
            error: true,
          },
        ])
        return
      }

      // Extract the response text - handle both direct response and nested response object
      let responseText = ''
      if (typeof data.response === 'string') {
        responseText = data.response
      } else if (typeof data.response === 'object' && data.response !== null && 'response' in data.response) {
        responseText = data.response.response
      } else if (data.response) {
        responseText = JSON.stringify(data.response)
      }

      if (!responseText) {
        responseText = 'I could not generate a response.'
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: responseText,
        timestamp: Date.now(),
      }

      setMessages(prev => [...prev, botMessage])
    } catch (err) {
      setIsTyping(false)
      setError('Network error. Please try again.')
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          type: 'bot',
          content: 'Sorry, I encountered a network error. Please try again.',
          timestamp: Date.now(),
          error: true,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={`min-h-screen transition-colors ${isDark ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950' : 'bg-gradient-to-br from-slate-50 via-white to-slate-100'}`}>
      {/* Chat Bubble - Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className={`fixed bottom-6 right-6 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 z-40 p-4 ${
            isDark
              ? 'bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600'
              : 'bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500'
          }`}
        >
          <MessageCircle className="w-6 h-6 text-white" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className={`fixed bottom-6 right-6 w-full sm:w-96 h-96 sm:h-[600px] rounded-2xl shadow-2xl overflow-hidden flex flex-col z-50 ${
          isDark ? 'bg-slate-900' : 'bg-white'
        }`}>
          {/* Header */}
          <div className={`flex items-center justify-between p-4 border-b ${
            isDark
              ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-slate-700'
              : 'bg-gradient-to-r from-blue-500 to-blue-600 border-slate-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 bg-white rounded-full flex items-center justify-center animate-pulse">
                <MessageCircle className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="font-semibold text-white text-sm">Lyzr Assistant</h2>
                <p className="text-xs text-blue-100">Always online</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsDark(!isDark)}
                className={`p-2 rounded-lg transition-colors ${
                  isDark
                    ? 'hover:bg-slate-700'
                    : 'hover:bg-slate-100'
                }`}
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-white" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" />
                )}
              </button>
              <button
                onClick={() => {
                  setIsOpen(false)
                  setError(null)
                }}
                className={`p-2 rounded-lg transition-colors ${
                  isDark
                    ? 'hover:bg-slate-700'
                    : 'hover:bg-slate-100'
                }`}
              >
                <X className={`w-4 h-4 ${isDark ? 'text-white' : 'text-slate-700'}`} />
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${
            isDark ? 'bg-slate-900' : 'bg-slate-50'
          }`}>
            {messages.length === 0 ? (
              <div className={`flex flex-col items-center justify-center h-full text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                <MessageCircle className="w-12 h-12 mb-3 opacity-20" />
                <p className="text-sm">Ask me about Lyzr.ai features, services, and more!</p>
              </div>
            ) : (
              <>
                {messages.map(message => (
                  <div
                    key={message.id}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
                        message.type === 'user'
                          ? isDark
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-blue-500 text-white rounded-br-none'
                          : isDark
                          ? message.error
                            ? 'bg-red-900 text-red-100 rounded-bl-none'
                            : 'bg-slate-800 text-slate-100 rounded-bl-none'
                          : message.error
                          ? 'bg-red-100 text-red-900 rounded-bl-none'
                          : 'bg-slate-200 text-slate-900 rounded-bl-none'
                      } shadow-sm transition-all`}
                    >
                      <p className="text-sm break-words">{message.content}</p>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex justify-start">
                    <div className={`px-4 py-3 rounded-lg rounded-bl-none ${
                      isDark ? 'bg-slate-800' : 'bg-slate-200'
                    }`}>
                      <div className="flex gap-1">
                        <div className={`w-2 h-2 rounded-full animate-bounce ${isDark ? 'bg-slate-400' : 'bg-slate-500'}`}></div>
                        <div className={`w-2 h-2 rounded-full animate-bounce ${isDark ? 'bg-slate-400' : 'bg-slate-500'}`} style={{ animationDelay: '0.2s' }}></div>
                        <div className={`w-2 h-2 rounded-full animate-bounce ${isDark ? 'bg-slate-400' : 'bg-slate-500'}`} style={{ animationDelay: '0.4s' }}></div>
                      </div>
                    </div>
                  </div>
                )}

                {error && (
                  <div className={`px-4 py-2 rounded-lg text-xs ${
                    isDark
                      ? 'bg-red-900/20 text-red-300 border border-red-900/30'
                      : 'bg-red-100 text-red-700 border border-red-300'
                  }`}>
                    {error}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input Section */}
          <div className={`border-t p-4 ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-100'}`}>
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <Input
                type="text"
                placeholder="Ask about Lyzr.ai..."
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                disabled={isLoading}
                className={`flex-1 rounded-full px-4 py-2 text-sm transition-all ${
                  isDark
                    ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400 focus:border-blue-500'
                    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500 focus:border-blue-500'
                } disabled:opacity-50`}
              />
              <button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                className={`p-2 rounded-full transition-all transform hover:scale-110 ${
                  isLoading || !inputValue.trim()
                    ? 'opacity-50 cursor-not-allowed'
                    : isDark
                    ? 'bg-blue-600 hover:bg-blue-500'
                    : 'bg-blue-500 hover:bg-blue-400'
                } text-white`}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
