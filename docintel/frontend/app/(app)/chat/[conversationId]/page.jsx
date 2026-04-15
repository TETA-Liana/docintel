'use client';
import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { MdArrowBack, MdSend, MdArticle } from 'react-icons/md';
import api from '../../../../src/lib/api';
import { useWorkspace } from '../../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../../src/components/LoadingState.jsx';

// Renders assistant text, converting "[1]", "[2]" markers into clickable
// citation chips that scroll to / highlight the matching source card.
function MessageContent({ text, citations, onCiteClick }) {
  if (!text) return null;
  const parts = text.split(/(\[\d+\])/g);
  return (
    <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">
      {parts.map((part, i) => {
        const match = part.match(/^\[(\d+)\]$/);
        if (match) {
          const ref = Number(match[1]);
          const citation = citations?.find((c) => c.ref === ref);
          if (!citation) return part;
          return (
            <span key={i} className="citation-chip" onClick={() => onCiteClick(ref)} title={citation.documentName}>
              {ref}
            </span>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </p>
  );
}

export default function ConversationPage() {
  const { conversationId } = useParams();
  const { currentWorkspace } = useWorkspace();
  const router = useRouter();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [pendingCitations, setPendingCitations] = useState(null);
  const [activeCitationRef, setActiveCitationRef] = useState(null);

  const scrollRef = useRef(null);
  const citationRefs = useRef({});

  useEffect(() => {
    if (!currentWorkspace) return;
    api.get(`/workspaces/${currentWorkspace.id}/conversations/${conversationId}`)
      .then(({ data }) => {
        setConversation(data);
        setMessages(data.messages);
      })
      .finally(() => setLoading(false));
  }, [currentWorkspace, conversationId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, streamingText]);

  function handleCiteClick(ref) {
    setActiveCitationRef(ref);
    citationRefs.current[ref]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const content = input.trim();
    setInput('');
    setSending(true);
    setStreamingText('');
    setPendingCitations(null);
    setActiveCitationRef(null);

    setMessages((prev) => [...prev, { id: `temp-${Date.now()}`, role: 'USER', content, createdAt: new Date().toISOString() }]);

    let accumulated = '';
    let citationsForThisTurn = null;
    api.streamMessage(
      `/workspaces/${currentWorkspace.id}/conversations/${conversationId}/messages`,
      { content },
      {
        onCitations: (citations) => {
          citationsForThisTurn = citations;
          setPendingCitations(citations);
        },
        onToken: (text) => {
          accumulated += text;
          setStreamingText(accumulated);
        },
        onDone: () => {
          setMessages((prev) => [
            ...prev,
            { id: `assistant-${Date.now()}`, role: 'ASSISTANT', content: accumulated, citations: citationsForThisTurn, createdAt: new Date().toISOString() },
          ]);
          setStreamingText('');
          setPendingCitations(null);
          setSending(false);
        },
        onError: (message) => {
          toast.error(message || 'Something went wrong generating a response');
          setStreamingText('');
          setSending(false);
        },
      }
    );
  }

  if (loading || !conversation) return <LoadingState />;

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-6xl gap-6">
      <div className="flex flex-1 flex-col">
        <div className="mb-4 flex items-center gap-2">
          <button onClick={() => router.push('/chat')} className="btn-ghost !px-2"><MdArrowBack /></button>
          <div>
            <h1 className="font-display text-xl text-ink-800">{conversation.title}</h1>
            <p className="text-xs text-ink-400">
              {conversation.documents.length > 0 ? conversation.documents.map((d) => d.document.originalName).join(', ') : 'Searching entire workspace'}
            </p>
          </div>
        </div>

        <div ref={scrollRef} className="card flex-1 space-y-4 overflow-y-auto p-6">
          {messages.length === 0 && !streamingText && (
            <p className="py-10 text-center text-sm text-ink-400">Ask a question about {conversation.documents.length > 0 ? 'this document' : 'your workspace documents'} to get started.</p>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'USER' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-xl px-4 py-3 ${m.role === 'USER' ? 'bg-brand-500 text-white' : 'bg-paper-100'}`}>
                {m.role === 'USER' ? (
                  <p className="text-sm">{m.content}</p>
                ) : (
                  <MessageContent text={m.content} citations={m.citations} onCiteClick={handleCiteClick} />
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-xl bg-paper-100 px-4 py-3">
                {streamingText ? (
                  <MessageContent text={streamingText} citations={pendingCitations} onCiteClick={handleCiteClick} />
                ) : (
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-300 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-300 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-300" />
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={sendMessage} className="mt-4 flex gap-2">
          <input
            className="input"
            placeholder="Ask a question..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button type="submit" disabled={sending || !input.trim()} className="btn-primary !px-4">
            <MdSend />
          </button>
        </form>
      </div>

      {/* Citations side panel */}
      <div className="hidden w-80 flex-shrink-0 lg:block">
        <div className="card sticky top-8 max-h-[calc(100vh-8rem)] overflow-y-auto p-5">
          <h2 className="font-display text-sm uppercase tracking-wide text-ink-500">Sources</h2>
          <div className="mt-3 space-y-3">
            {(pendingCitations || messages.filter((m) => m.role === 'ASSISTANT').at(-1)?.citations || []).map((c) => (
              <div
                key={c.ref}
                ref={(el) => (citationRefs.current[c.ref] = el)}
                className={`rounded-lg border p-3 text-xs transition-colors ${activeCitationRef === c.ref ? 'border-highlight-400 bg-highlight-200/40' : 'border-ink-100'}`}
              >
                <div className="mb-1 flex items-center gap-1.5 font-medium text-ink-700">
                  <span className="citation-chip">{c.ref}</span>
                  <MdArticle size={12} className="text-ink-400" />
                  <span className="truncate">{c.documentName}</span>
                </div>
                <p className="text-ink-500">{c.snippet}</p>
              </div>
            ))}
            {!pendingCitations && messages.filter((m) => m.role === 'ASSISTANT').length === 0 && (
              <p className="text-xs text-ink-400">Sources for the assistant&rsquo;s answers will appear here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
