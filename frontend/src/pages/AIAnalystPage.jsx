import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Send, Trash2, Sparkles, Upload, Database, User } from 'lucide-react'
import { useData } from '@/context/DataContext'
import {
  askQuestion,
  getConversationHistory,
  clearConversation,
  getSuggestedQuestions,
} from '@/services/api'
import toast from 'react-hot-toast'

export default function AIAnalystPage() {
  const { hasData, sessionId, datasetInfo } = useData()
  const [messages, setMessages] = useState([])
  const [suggested, setSuggested] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    getSuggestedQuestions()
      .then((res) => setSuggested(res.data.questions || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!sessionId) return
    getConversationHistory(sessionId)
      .then((res) => setMessages(res.data.history || []))
      .catch(() => {})
  }, [sessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const sendMessage = async (text) => {
    const q = (text ?? input).trim()
    if (!q || sending || !sessionId) return

    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: q }])
    setSending(true)

    try {
      const res = await askQuestion(sessionId, q)
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data.answer,
          sources: res.data.sources,
          data_used: res.data.data_used,
        },
      ])
    } catch (err) {
      toast.error(err.message)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Unable to process request: ${err.message}` },
      ])
    } finally {
      setSending(false)
    }
  }

  const handleClear = async () => {
    if (!sessionId) return
    try {
      await clearConversation(sessionId)
      setMessages([])
      toast.success('Conversation cleared')
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-96 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--accent-muted)' }}>
          <Bot size={28} style={{ color: 'var(--accent)' }} />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>FinSight Analyst Ready</h2>
        <p className="text-sm mb-6 max-w-md" style={{ color: 'var(--text-muted)' }}>
          Upload your financial dataset or load demo data so FinSight Analyst can compute verified answers from your numbers.
        </p>
        <Link to="/upload" className="btn btn-primary">
          <Upload size={18} />
          Upload Financial Data
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-4" style={{ height: 'calc(100vh - 140px)' }}>
      <div className="card py-3 px-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 flex items-center justify-center">
            <Bot size={18} className="text-blue-400" />
          </div>
          <div>
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              FinSight Analyst
            </div>
            <div className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <Database size={12} />
              Grounded in {datasetInfo?.filename || 'loaded dataset'} ({datasetInfo?.row_count?.toLocaleString()} rows)
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={handleClear} className="btn btn-ghost text-xs py-1.5 px-3">
            <Trash2 size={14} />
            Clear Chat
          </button>
        )}
      </div>

      <div className="card flex-1 overflow-y-auto flex flex-col gap-4">
        {messages.length === 0 ? (
          <div className="my-auto text-center py-6 space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto">
              <Sparkles size={22} className="text-blue-400" />
            </div>
            <div>
              <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                Ask anything about your financial data
              </h3>
              <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
                All numerical answers are calculated directly from your dataset in Python before generating explanations.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
              {suggested.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="text-xs px-3 py-2 rounded-xl border text-left transition-all hover:border-blue-500/50"
                  style={{
                    background: 'var(--bg-primary)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center flex-shrink-0 mt-1">
                  <Bot size={16} className="text-blue-400" />
                </div>
              )}
              <div className={`max-w-2xl chat-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}>
                <div className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                    {msg.sources.map((s) => (
                      <span
                        key={s}
                        className="text-[11px] px-2 py-0.5 rounded-md"
                        style={{ background: 'rgba(59,130,246,0.12)', color: '#60A5FA' }}
                      >
                        Source: {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-700 flex items-center justify-center flex-shrink-0 mt-1">
                  <User size={16} className="text-white" />
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center flex-shrink-0">
              <Bot size={16} className="text-blue-400" />
            </div>
            <div className="chat-bubble assistant text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0.15s' }} />
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0.3s' }} />
              <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>Computing financial context...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {messages.length > 0 && suggested.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {suggested.slice(0, 4).map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q)}
              disabled={sending}
              className="text-xs px-3 py-1.5 rounded-lg border whitespace-nowrap flex-shrink-0"
              style={{
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          sendMessage()
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about revenue trends, top expense categories, profit margin, or risks..."
          className="input flex-1"
          disabled={sending}
        />
        <button type="submit" className="btn btn-primary px-5" disabled={sending || !input.trim()}>
          <Send size={16} />
          Ask
        </button>
      </form>
    </div>
  )
}
