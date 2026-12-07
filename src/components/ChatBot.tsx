import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { sendAIMessage, AI_PROVIDER, type Message } from '../lib/ai-chat';

const CHIPS = ['Who are you?', 'What do you build?', 'What are you working on?', 'How can I reach you?'];

const ChatBot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [value, setValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [headerCloseHover, setHeaderCloseHover] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    // Auto-scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Focus goes to the input when the panel opens, and back to the button when it closes.
    useEffect(() => {
        if (!isOpen) return;
        const button = buttonRef.current;
        const timer = setTimeout(() => inputRef.current?.focus(), 50);
        return () => {
            clearTimeout(timer);
            button?.focus();
        };
    }, [isOpen]);

    const handleSend = async (overrideText?: string) => {
        const userText = (overrideText ?? value).trim();
        if (!userText || isLoading || !AI_PROVIDER) return;
        const history = messages;
        setValue('');
        setMessages(prev => [...prev, { role: 'user', text: userText }]);
        setIsLoading(true);
        try {
            const aiText = await sendAIMessage(history, userText);
            setMessages(prev => [...prev, { role: 'model', text: aiText }]);
        } catch {
            setMessages(prev => [...prev, { role: 'model', text: 'Something went wrong. Try again.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleChipClick = (chipText: string) => {
        handleSend(chipText);
    };

    return (
        <>
            {/* Floating chat button */}
            <button
                ref={buttonRef}
                className={`chat-fab mono ${isOpen ? 'hidden sm:flex' : 'flex'}`}
                onClick={() => setIsOpen(o => !o)}
                aria-expanded={isOpen}>
                {isOpen ? 'Close' : 'Ask Karl'}
            </button>

            {/* Chat panel — always in DOM, visibility via opacity + transform + pointer-events */}
            <div
                role="dialog"
                aria-label="Chat with Karl's AI assistant"
                inert={!isOpen}
                className="fixed z-40 flex flex-col
                    bottom-0 right-0 left-0 h-[85dvh]
                    sm:bottom-20 sm:right-6 sm:left-auto sm:w-[380px] sm:h-[560px] sm:max-h-[calc(100dvh-7rem)]"
                style={{
                    background: 'var(--color-bg)',
                    border: '1px solid var(--color-rule)',
                    borderRadius: 2,
                    boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                    transform: isOpen ? 'translateY(0)' : 'translateY(16px)',
                    opacity: isOpen ? 1 : 0,
                    pointerEvents: isOpen ? 'auto' : 'none',
                    transition: 'transform 220ms ease-out, opacity 220ms ease-out',
                }}>
                {/* Panel header */}
                <div
                    className="flex items-center justify-between px-4 h-12 shrink-0"
                    style={{ borderBottom: '1px solid var(--color-rule)' }}>
                    <span className="mono">Ask Karl</span>
                    <button
                        onClick={() => setIsOpen(false)}
                        aria-label="Close chat panel"
                        onMouseEnter={() => setHeaderCloseHover(true)}
                        onMouseLeave={() => setHeaderCloseHover(false)}
                        style={{
                            color: headerCloseHover ? 'var(--color-fg)' : 'var(--color-fg-3)',
                            width: 32,
                            height: 32,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 2,
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'color 150ms ease',
                        }}>
                        <svg
                            width={24}
                            height={24}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            aria-hidden="true">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Message list */}
                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2" aria-live="polite">
                    {/* Chips — shown only before first message */}
                    {messages.length === 0 && !isLoading && (
                        <div className="flex flex-wrap gap-2 justify-center mt-auto pt-4">
                            {CHIPS.map(chip => (
                                <button
                                    key={chip}
                                    className="mono"
                                    onClick={() => handleChipClick(chip)}
                                    style={{
                                        padding: '8px 12px',
                                        borderRadius: 2,
                                        border: '1px solid var(--color-rule)',
                                        color: 'var(--color-fg)',
                                    }}>
                                    {chip}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Message bubbles */}
                    {messages.map((msg, i) =>
                        msg.role === 'model' ? (
                            // AI bubble
                            <div
                                key={i}
                                style={{
                                    alignSelf: 'flex-start',
                                    maxWidth: '85%',
                                    background: 'var(--color-bg)',
                                    border: '1px solid var(--color-rule)',
                                    borderRadius: 2,
                                    padding: '8px 16px',
                                    fontFamily: 'var(--font-sans)',
                                    fontSize: 15,
                                    lineHeight: 1.5,
                                    color: 'var(--color-fg)',
                                }}>
                                <div className="chat-md">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                                </div>
                            </div>
                        ) : (
                            // User bubble
                            <div
                                key={i}
                                style={{
                                    alignSelf: 'flex-end',
                                    maxWidth: '85%',
                                    background: 'var(--color-fg)',
                                    borderRadius: 2,
                                    padding: '8px 16px',
                                    fontFamily: 'var(--font-sans)',
                                    fontSize: 15,
                                    lineHeight: 1.5,
                                    color: 'var(--color-bg)',
                                }}>
                                {msg.text}
                            </div>
                        )
                    )}

                    {/* Loading dot bubble */}
                    {isLoading && (
                        <div
                            style={{
                                alignSelf: 'flex-start',
                                border: '1px solid var(--color-rule)',
                                borderRadius: 2,
                                padding: '8px 16px',
                                display: 'flex',
                                gap: 4,
                                alignItems: 'center',
                            }}>
                            {[0, 150, 300].map(delay => (
                                <span
                                    key={delay}
                                    style={{
                                        width: 6,
                                        height: 6,
                                        borderRadius: '50%',
                                        background: 'var(--color-fg-3)',
                                        display: 'inline-block',
                                        animation: `chatDotPulse 800ms ${delay}ms ease-in-out infinite`,
                                    }}
                                />
                            ))}
                        </div>
                    )}

                    {/* Auto-scroll anchor */}
                    <div ref={messagesEndRef} />
                </div>

                {/* Panel footer — input row */}
                <div
                    className="shrink-0 flex items-center gap-2 px-4"
                    style={{
                        borderTop: '1px solid var(--color-rule)',
                        opacity: isLoading ? 0.6 : 1,
                        height: 'calc(3.5rem + env(safe-area-inset-bottom, 0px))',
                        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
                    }}>
                    <input
                        ref={inputRef}
                        type="text"
                        value={value}
                        onChange={e => setValue(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === 'Enter') handleSend();
                        }}
                        disabled={isLoading}
                        placeholder="Ask me anything about Karl…"
                        aria-label="Type your question"
                        className="flex-1 bg-transparent outline-none text-[15px]"
                        style={{ fontFamily: 'var(--font-sans)', color: 'var(--color-fg)' }}
                    />
                    <button
                        onClick={() => handleSend()}
                        disabled={!value.trim() || isLoading}
                        aria-label="Send message"
                        style={{
                            background: value.trim() && !isLoading ? 'var(--color-fg)' : 'var(--color-rule)',
                            color: 'var(--color-bg)',
                            opacity: !value.trim() || isLoading ? 0.5 : 1,
                            cursor: !value.trim() || isLoading ? 'not-allowed' : 'pointer',
                            width: 36,
                            height: 36,
                            borderRadius: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            border: 'none',
                        }}>
                        <svg
                            width={24}
                            height={24}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true">
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                        </svg>
                    </button>
                </div>
            </div>
        </>
    );
};

export default ChatBot;
