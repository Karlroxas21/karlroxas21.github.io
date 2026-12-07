import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAnalytics } from '../../../hooks/use-analytics';
import { useTheme } from '../../../providers/theme-context';
import type { CoverScene, CoverStatus } from '../utils/scene';
import '../cover.css';

/** Section id and label, in row order. Exactly eight: the monolith is 8 services × 27 cubelets. */
const SECTIONS = [
    ['about', 'about'],
    ['work', 'work'],
    ['services', 'services'],
    ['writing', 'writing'],
    ['exp', 'experience'],
    ['skills', 'skills'],
    ['education', 'education'],
    ['contact', 'contact'],
] as const;

/**
 * The page cover: a tangled monolith that untwists itself and splits into eight services, each one a
 * link to a section. Put back together it can be twisted by hand, and the page below goes legacy with
 * it. Underneath is a plain nav, which is all that is left when WebGL isn't available.
 */
const Cover = () => {
    const { theme } = useTheme();
    const { trackEvent } = useAnalytics();
    const canvas = useRef<HTMLCanvasElement>(null);
    const links = useRef<HTMLElement[]>([]);
    const scene = useRef<CoverScene | null>(null);
    const [mode, setMode] = useState<'loading' | 'live' | 'flat'>('loading');
    const [status, setStatus] = useState<CoverStatus>({
        landed: 0,
        moves: 0,
        split: true,
        busy: true,
        tangled: false,
    });
    const { landed, moves, split, busy, tangled } = status;

    useEffect(() => {
        let cancelled = false;
        // three.js stays out of the main bundle: the page is readable before the cover exists.
        import('../utils/scene')
            .then(({ createScene }) => {
                if (cancelled) return;
                scene.current = createScene(canvas.current!, links.current, setStatus);
                setMode('live');
            })
            .catch(() => {
                if (!cancelled) setMode('flat');
            });
        return () => {
            cancelled = true;
            scene.current?.dispose();
            scene.current = null;
        };
    }, []);

    useEffect(() => {
        if (mode === 'live') scene.current?.setDark(theme === 'dark');
    }, [theme, mode]);

    // While the monolith is tangled the page is its own "before" picture. Untangled, it modernises again.
    // A hard cut on purpose: a view transition would freeze a ghost of the canvas and swallow the next click.
    useEffect(() => {
        document.documentElement.toggleAttribute('data-legacy', tangled);
        return () => void document.documentElement.removeAttribute('data-legacy');
    }, [tangled]);

    const toggle = () => {
        scene.current?.split(!split);
        trackEvent(split ? 'Recompose' : 'Decompose', 'Cover', 'toggle');
    };

    return (
        <div className={`cover cover--${mode}`}>
            <canvas ref={canvas} className="cover__canvas" aria-hidden="true" />
            <nav className={`cover__nav${split ? '' : ' cover__nav--whole'}`} aria-label="Sections">
                {SECTIONS.map(([id, label], i) => (
                    <Link
                        key={id}
                        to={`#${id}`}
                        ref={el => {
                            if (el) links.current[i] = el;
                        }}
                        className={`cover__link${mode === 'flat' || i < landed ? ' is-on' : ''}`}
                        onPointerEnter={() => scene.current?.hot(i)}
                        onPointerLeave={() => {
                            scene.current?.hot(-1);
                            scene.current?.press(-1);
                        }}
                        onPointerDown={() => scene.current?.press(i)}
                        onPointerUp={() => scene.current?.press(-1)}
                        onPointerCancel={() => scene.current?.press(-1)}
                        onFocus={e => {
                            // Keyboard focus only: a clicked link keeps focus and would stay lifted.
                            if (e.currentTarget.matches(':focus-visible')) scene.current?.hot(i);
                        }}
                        onBlur={() => scene.current?.hot(-1)}
                        onClick={() => trackEvent(`Click ${label}`, 'Cover', id)}>
                        {label}
                    </Link>
                ))}
            </nav>
            {mode === 'live' && (
                <div className="cover__bar">
                    <span className="cover__note" aria-hidden="true">
                        {!split ? (
                            busy ? (
                                '// putting the legacy back'
                            ) : (
                                <>
                                    {`// ${moves} twist${moves === 1 ? '' : 's'} of legacy`}
                                    <span className="max-sm:hidden">, still in production</span>
                                </>
                            )
                        ) : moves ? (
                            `// untangling: ${moves} to go`
                        ) : landed < SECTIONS.length ? (
                            '// one service at a time'
                        ) : (
                            '// my day job, in one cube'
                        )}
                    </span>
                    <span className="cover__actions">
                        {!split && (
                            <button
                                type="button"
                                className="cover__toggle"
                                aria-label="Tangle the monolith some more"
                                disabled={busy}
                                onClick={() => {
                                    scene.current?.scramble();
                                    trackEvent('Scramble', 'Cover', 'button');
                                }}>
                                scramble
                            </button>
                        )}
                        <button
                            type="button"
                            className="cover__toggle"
                            aria-label={split ? 'Recompose the monolith' : 'Decompose the monolith'}
                            onClick={toggle}>
                            {split ? 'recompose' : 'decompose'}
                        </button>
                    </span>
                </div>
            )}
        </div>
    );
};

export default Cover;
