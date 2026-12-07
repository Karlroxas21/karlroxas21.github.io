import { Link } from 'react-router';
import { PROJECTS } from './data';
import ExtIcon from './ExtIcon';
import Section from './Section';
import { Rule } from '../features/thread';
import { useAnalytics } from '../hooks/use-analytics';

const Work = () => {
    const { trackEvent } = useAnalytics();
    return (
        <Section id="work" title="Selected Work">
            <ul className="rows">
                {PROJECTS.map(p => (
                    <li className="work" key={p.n}>
                        <Rule />
                        <div>
                            <h3 className="work__title">
                                {p.link ? (
                                    <Link
                                        to={p.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`${p.title} (opens in a new tab)`}
                                        onClick={() => trackEvent(`Click Project ${p.title}`, 'Work', p.n)}>
                                        {p.title}
                                        <ExtIcon />
                                    </Link>
                                ) : (
                                    p.title
                                )}
                            </h3>
                            <p className="row__desc">{p.desc}</p>
                            <p className="row__meta mono num">{[p.year, ...p.tags].join(' · ')}</p>
                        </div>
                        {p.figure && (
                            <div className={`fig fig--${p.figure.kind}`} aria-hidden="true">
                                {p.figure.src.map(src => (
                                    <img key={src} src={src} alt="" loading="lazy" decoding="async" />
                                ))}
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Work;
