import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import { PROFILE } from './data';
import { useAnalytics } from '../hooks/use-analytics';

interface Chrome {
    theme: string;
    onToggleTheme: () => void;
}

/** The sections worth a place in the bar, by id. On a phone only the last one fits. */
const NAV = [
    ['about', 'About'],
    ['work', 'Work'],
    ['services', 'Services'],
    ['writing', 'Writing'],
    ['exp', 'Experience'],
    ['skills', 'Skills'],
    ['contact', 'Contact'],
] as const;

const Chrome = ({ theme, onToggleTheme }: Chrome) => {
    const { trackEvent } = useAnalytics();
    const [at, setAt] = useState({ id: '', title: '' });

    // The section under the line the thread has been pulled to (see `view-timeline-inset` in index.css).
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                for (const e of entries)
                    if (e.isIntersecting)
                        setAt({ id: e.target.id, title: e.target.querySelector('h2')?.textContent ?? '' });
            },
            { rootMargin: '-55% 0px -45% 0px' }
        );
        document.querySelectorAll('main section[id]').forEach(s => observer.observe(s));
        return () => observer.disconnect();
    }, []);

    const flip = (button: HTMLElement) => {
        trackEvent('Toggle Theme', 'Chrome', theme === 'dark' ? 'dark→light' : 'light→dark');
        const root = document.documentElement;
        if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches)
            return onToggleTheme();
        // The new theme opens out from the toggle (`theme-open` in index.css).
        const box = button.getBoundingClientRect();
        root.style.setProperty('--theme-x', `${box.left + box.width / 2}px`);
        root.style.setProperty('--theme-y', `${box.top + box.height / 2}px`);
        root.classList.add('theming');
        document
            .startViewTransition(() => flushSync(onToggleTheme))
            .finished.finally(() => root.classList.remove('theming'));
    };

    const skip = () => {
        const main = document.querySelector('main')!;
        main.tabIndex = -1; // focusable from here only, never a tab stop
        main.focus();
    };

    return (
        <header className="topbar">
            <div className="wrap topbar__in mono">
                {/* A button, not a link: HashRouter would read a `#main` href as a route. */}
                <button className="skip mono" onClick={skip}>
                    Skip to content
                </button>
                <Link to="/#top" className="brand">
                    {PROFILE.initials}
                </Link>
                {at.title && <span className="topbar__at">{at.title}</span>}

                <nav className="nav" aria-label="Sections">
                    {NAV.map(([id, label]) => (
                        <Link
                            key={id}
                            to={`/#${id}`}
                            className={id === 'contact' ? 'nav__keep' : undefined}
                            aria-current={at.id === id ? 'true' : undefined}
                            onClick={() => trackEvent(`Click ${label}`, 'Chrome', id)}>
                            {label}
                        </Link>
                    ))}
                </nav>

                <button
                    className="theme-toggle mono"
                    onClick={e => flip(e.currentTarget)}
                    aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                    data-theme={theme}>
                    <span className="max-sm:hidden">{theme === 'dark' ? 'Dark' : 'Light'}</span>
                </button>
            </div>
        </header>
    );
};

export default Chrome;
