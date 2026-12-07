import { useParams, Link } from 'react-router';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/atom-one-dark.css';
import { useAnalytics } from '../hooks/use-analytics';
import { useTheme } from '../providers/theme-context';
import Chrome from '../components/Chrome';

const Blog = () => {
    const { title } = useParams();
    const [content, setContent] = useState<string | null>(null);
    const { theme, toggleTheme } = useTheme();
    const { trackEvent } = useAnalytics();

    useEffect(() => {
        if (!title) return;
        fetch(`/files/articles/${title}.md`)
            .then(res => (res.ok ? res.text() : Promise.reject()))
            .then(text => setContent(text))
            .catch(() => setContent(''));
    }, [title]);

    useEffect(() => {
        if (!title) return;
        trackEvent(`Read Blog ${title}`, 'Blog', title);
    }, [title, trackEvent]);

    if (!title) return null;

    return (
        <div className="site">
            <Chrome theme={theme} onToggleTheme={toggleTheme} />
            <main className="wrap">
                <section className="sec blog-section">
                    <i className="node" aria-hidden="true" />
                    <Link
                        to="/#writing"
                        className="blog-back mono"
                        onClick={() => trackEvent('Back from Blog', 'Blog', title ?? '')}>
                        ← Writing
                    </Link>

                    {content === null ? (
                        <p className="mono">Loading…</p>
                    ) : content === '' ? (
                        <p className="display">This post is not here.</p>
                    ) : (
                        <article className="blog-article">
                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                                {content}
                            </ReactMarkdown>
                        </article>
                    )}
                </section>
            </main>
        </div>
    );
};

export default Blog;
