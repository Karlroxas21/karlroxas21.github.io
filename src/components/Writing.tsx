import { Link } from 'react-router';
import { POSTS } from './data';
import ExtIcon from './ExtIcon';
import Section from './Section';
import { Rule } from '../features/thread';
import { useAnalytics } from '../hooks/use-analytics';

const Writing = () => {
    const { trackEvent } = useAnalytics();
    return (
        <Section id="writing" title="Writing">
            <ul className="rows">
                {POSTS.map(p => (
                    <li className="row--split" key={p.link}>
                        <Rule />
                        <span className="mono num">{p.date}</span>
                        <div>
                            <h3 className="row__title">
                                <Link
                                    to={p.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => trackEvent(`Open Post ${p.title}`, 'Writing', p.link)}>
                                    {p.title}
                                    <ExtIcon />
                                </Link>
                            </h3>
                            <p className="row__meta mono num">
                                {p.tag} · {p.readtime} read
                            </p>
                        </div>
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Writing;
