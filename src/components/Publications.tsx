import { PUBLICATIONS, PROFILE } from './data';
import ExtIcon from './ExtIcon';
import Section from './Section';
import { Rule } from '../features/thread';
import { useAnalytics } from '../hooks/use-analytics';

const Publications = () => {
    const { trackEvent } = useAnalytics();
    return (
        <Section id="publications" title="Publications">
            <ul className="rows">
                {PUBLICATIONS.map(p => (
                    <li className="row--split" key={p.doi}>
                        <Rule />
                        <span className="mono num">
                            {p.venue} {p.year}
                        </span>
                        <div>
                            <h3 className="row__title">
                                <a
                                    href={`https://doi.org/${p.doi}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => trackEvent(`Open Publication ${p.venue}`, 'Publications', p.doi)}>
                                    {p.title}
                                    <ExtIcon />
                                </a>
                            </h3>
                            <p className="row__desc">
                                {p.authors.map((a, i) => (
                                    <span key={a}>
                                        {a === PROFILE.name ? <b>{a}</b> : a}
                                        {i < p.authors.length - 1 ? ', ' : ''}
                                    </span>
                                ))}
                            </p>
                            <p className="row__desc">{p.summary}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Publications;
