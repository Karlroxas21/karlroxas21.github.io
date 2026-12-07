import { useEffect, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ThemeContext, type Theme } from './theme-context';

const STORAGE_KEY = 'theme';
const system = () => window.matchMedia('(prefers-color-scheme: dark)');

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const [theme, setTheme] = useState<Theme>(() => {
        if (typeof window === 'undefined') return 'light';
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') return stored;
        return system().matches ? 'dark' : 'light';
    });

    // A layout effect, so the toggle's view transition (see Chrome) captures the page already in its new theme.
    useLayoutEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('dark', theme === 'dark');
        root.dataset.theme = theme;
    }, [theme]);

    // Until the visitor picks a theme the site follows the system's, also when that changes mid-visit.
    useEffect(() => {
        const media = system();
        const follow = () => {
            if (!localStorage.getItem(STORAGE_KEY)) setTheme(media.matches ? 'dark' : 'light');
        };
        media.addEventListener('change', follow);
        return () => media.removeEventListener('change', follow);
    }, []);

    const pick = (next: Theme) => {
        localStorage.setItem(STORAGE_KEY, next);
        setTheme(next);
    };
    const toggleTheme = () => pick(theme === 'dark' ? 'light' : 'dark');

    return <ThemeContext.Provider value={{ theme, toggleTheme, setTheme: pick }}>{children}</ThemeContext.Provider>;
};
