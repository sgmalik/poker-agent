'use client';

import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { BackNav } from '@/components/BackNav';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useOffline } from '@/hooks/useOffline';
import { useAppStore } from '@/lib/store';
import type { ChatMessage } from '@/lib/types';
import { Send, Trash2, WifiOff, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function CoachPage() {
  const { isOnline } = useOffline();
  const { chatMessages, addChatMessage, clearChatMessages } = useAppStore();
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const wsUrl =
    typeof window !== 'undefined'
      ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/api/chat/ws`
      : '';

  const {
    isConnected,
    isConnecting,
    connect,
    disconnect,
    sendMessage,
    clearHistory,
  } = useWebSocket({
    url: wsUrl,
    onMessage: (message) => {
      setIsThinking(false);
      addChatMessage(message);
    },
    onConnect: () => {
      console.log('Connected to AI coach');
    },
    onDisconnect: () => {
      console.log('Disconnected from AI coach');
    },
    autoReconnect: true,
  });

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Connect when page loads (only once)
  const hasConnectedRef = useRef(false);
  useEffect(() => {
    if (isOnline && !hasConnectedRef.current) {
      hasConnectedRef.current = true;
      connect();
    }
    return () => {
      disconnect();
    };
  }, [isOnline, connect, disconnect]);

  const handleSend = () => {
    if (!input.trim() || !isConnected) return;

    // Add user message to chat
    addChatMessage({
      type: 'user',
      content: input.trim(),
      timestamp: new Date(),
    });

    setIsThinking(true);
    sendMessage(input.trim());
    setInput('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    clearChatMessages();
    clearHistory();
  };

  if (!isOnline) {
    return (
      <div className="space-y-6">
        <BackNav />
        <h1 className="text-2xl font-bold text-white">AI Coach</h1>
        <Card>
          <div className="text-center py-12">
            <WifiOff className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <h2 className="text-xl font-semibold text-white mb-2">Offline Mode</h2>
            <p className="text-gray-400">
              The AI coach requires an internet connection.
              <br />
              Please reconnect to chat with your coach.
            </p>
          </div>
        </Card>

        {/* Show previous messages if any */}
        {chatMessages.length > 0 && (
          <Card title="Previous Conversation">
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {chatMessages.map((msg, idx) => (
                <MessageBubble key={idx} message={msg} />
              ))}
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-180px)]">
      <BackNav />
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Coach</h1>
          <div className="flex items-center gap-2 text-sm">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-500' : isConnecting ? 'bg-yellow-500' : 'bg-red-500'
              }`}
            />
            <span className="text-gray-400">
              {isConnected ? 'Connected' : isConnecting ? 'Connecting...' : 'Disconnected'}
            </span>
          </div>
        </div>
        <Button variant="ghost" onClick={handleClear} title="Clear conversation">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto bg-gray-800/30 rounded-lg p-4 mb-4">
        {chatMessages.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="mb-4">Start a conversation with your AI poker coach.</p>
            <div className="text-sm space-y-2">
              <p>Try asking:</p>
              <p className="text-gray-300">&quot;How should I play AK on a dry flop?&quot;</p>
              <p className="text-gray-300">&quot;When should I 3-bet from the button?&quot;</p>
              <p className="text-gray-300">&quot;Analyze this spot: I have QQ on Kh Jh 5c&quot;</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {chatMessages.filter(m => m.type !== 'thinking').map((msg, idx) => (
              <MessageBubble key={idx} message={msg} />
            ))}
            {isThinking && (
              <div className="flex justify-start">
                <div className="bg-gray-700 text-gray-300 italic rounded-lg px-4 py-2 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="flex gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={isConnected ? 'Ask your coach anything...' : 'Connecting...'}
          disabled={!isConnected}
          className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
          rows={2}
        />
        <Button
          onClick={handleSend}
          disabled={!isConnected || !input.trim()}
          className="self-end"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.type === 'user';
  const isThinking = message.type === 'thinking';
  const isError = message.type === 'error';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-lg px-4 py-2 ${
          isUser
            ? 'bg-green-600 text-white'
            : isThinking
            ? 'bg-gray-700 text-gray-300 italic'
            : isError
            ? 'bg-red-900/50 text-red-300'
            : 'bg-gray-700 text-white'
        }`}
      >
        {isThinking && (
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Thinking...</span>
          </div>
        )}
        {!isThinking && (
          <>
            {isUser ? (
              <div className="whitespace-pre-wrap">{message.content}</div>
            ) : (
              <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-li:my-0">
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </div>
            )}
            {message.tool_calls && message.tool_calls.length > 0 && (
              <div className="mt-2 pt-2 border-t border-gray-600 text-xs text-gray-400">
                Tools used: {message.tool_calls.join(', ')}
              </div>
            )}
            {message.token_usage && (
              <div className="mt-1 text-xs text-gray-400">
                Tokens: {message.token_usage.total_tokens} (~$
                {message.token_usage.estimated_cost.toFixed(4)})
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
