import { useState } from 'react';
import { base44 } from '@/api/client';
import { useQuery } from '@tanstack/react-query';
import { BrainCircuit, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ReactMarkdown from 'react-markdown';

const QUICK_PROMPTS = [
  { label: 'Study plan', icon: '📅', prompt: 'Create a 2-week study plan for me based on my current level and goal.' },
  { label: 'Lesson ideas', icon: '💡', prompt: 'Suggest 5 creative lesson topics and activities for today.' },
  { label: 'Review feedback', icon: '✏️', prompt: 'I\'ll share some writing or notes — please give me corrections and feedback.' },
  { label: 'Grammar tip', icon: '📖', prompt: 'Explain a tricky grammar concept in this language with examples.' },
  { label: 'Vocabulary list', icon: '📝', prompt: 'Give me 15 essential vocabulary words for a beginner, with translations and example sentences.' },
  { label: 'Cultural insight', icon: '🌍', prompt: 'Share an interesting cultural fact or custom related to this language.' },
];

export default function AIAssistant() {
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [userMessage, setUserMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const { data: languages = [] } = useQuery({
    queryKey: ['languages'],
    queryFn: () => base44.entities.Language.list(),
  });

  const selectedLang = languages.find(l => l.id === selectedLanguage);

  const sendMessage = async (text) => {
    if (!text.trim() || !selectedLanguage) return;
    const userMsg = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setUserMessage('');
    setLoading(true);

    const context = selectedLang
      ? `The user is learning ${selectedLang.name} at ${selectedLang.level || 'beginner'} level. Goal: "${selectedLang.goal || 'general proficiency'}". `
      : '';

    const history = messages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `${context}You are a helpful language learning assistant specializing in ${selectedLang?.name || 'language learning'}. Be encouraging, clear, and concise. Use examples. Format responses with markdown when helpful.\n\nConversation history:\n${history}\n\nUser: ${text}\n\nAssistant:`,
      });
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-fraunces text-3xl font-semibold text-foreground">AI Assistant</h1>
        <p className="text-muted-foreground mt-1">Your personal language learning coach.</p>
      </div>

      {/* Language selector */}
      <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
        <SelectTrigger className="w-full max-w-xs">
          <SelectValue placeholder="Select a language to get started..." />
        </SelectTrigger>
        <SelectContent>
          {languages.map(l => (
            <SelectItem key={l.id} value={l.id}>{l.flag_emoji} {l.name} · {l.level}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Quick prompts */}
      {selectedLanguage && messages.length === 0 && (
        <div>
          <p className="text-sm text-muted-foreground mb-3">Quick start:</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {QUICK_PROMPTS.map(qp => (
              <button
                key={qp.label}
                onClick={() => sendMessage(qp.prompt)}
                className="flex items-center gap-2 p-3 border border-border/60 rounded-xl text-left text-sm hover:bg-secondary hover:border-primary/20 transition-all"
              >
                <span className="text-lg">{qp.icon}</span>
                <span className="font-medium text-foreground">{qp.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat messages */}
      {messages.length > 0 && (
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center mr-2 mt-0.5 flex-shrink-0">
                  <BrainCircuit className="w-3.5 h-3.5 text-primary" />
                </div>
              )}
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border/60 text-foreground'
              }`}>
                {msg.role === 'assistant' ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <BrainCircuit className="w-3.5 h-3.5 text-primary" />
              </div>
              <div className="bg-card border border-border/60 rounded-2xl px-4 py-3">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Input */}
      <div className="sticky bottom-0 bg-background pt-2">
        <div className="flex gap-3 items-end">
          <Textarea
            placeholder={selectedLanguage ? 'Ask anything about your language learning...' : 'Select a language first'}
            value={userMessage}
            onChange={e => setUserMessage(e.target.value)}
            disabled={!selectedLanguage || loading}
            rows={2}
            className="resize-none"
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(userMessage);
              }
            }}
          />
          <Button
            onClick={() => sendMessage(userMessage)}
            disabled={!selectedLanguage || !userMessage.trim() || loading}
            size="icon"
            className="h-[60px] w-[60px] flex-shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
        {messages.length > 0 && (
          <button onClick={() => setMessages([])} className="text-xs text-muted-foreground hover:text-foreground mt-2 transition-colors">
            Clear conversation
          </button>
        )}
      </div>
    </div>
  );
}
