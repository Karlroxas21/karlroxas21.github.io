import { SERVICES, PROFILE } from './data';
import Section from './Section';
import { Rule } from '../features/thread';
import { useAnalytics } from '../hooks/use-analytics';

const Services = () => {
    const { trackEvent } = useAnalytics();
    return (
        <Section id="services" title="Services">
            <p className="lede">Available for contract and freelance work, remote or hybrid from Taguig.</p>
            <ul className="rows">
                {SERVICES.map((s, i) => (
                    <li key={s.n}>
                        <Rule />
                        {/* Native disclosure: it opens from the keyboard and find-in-page reaches inside closed ones. */}
                        <details className="svc" open={i === 0}>
                            <summary>
                                <span className="row--split">
                                    <span className="mono num" aria-hidden="true">
                                        {s.n}
                                    </span>
                                    <span className="row__title">{s.title}</span>
                                </span>
                            </summary>
                            <div className="svc__body">
                                <p className="row__desc">{s.desc}</p>
                                <ul className="ticks">
                                    {s.includes.map(item => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                                <p className="row__meta mono">{s.stack.join(' · ')}</p>
                            </div>
                        </details>
                    </li>
                ))}
            </ul>
            <p className="note">
                <Rule />
                Got something that fits?{' '}
                <span className="dim">
                    Tell me the scope and the deadline at{' '}
                    <a
                        className="link"
                        href={`mailto:${PROFILE.email}`}
                        onClick={() => trackEvent('Click Services Email', 'Services', 'inquiry')}>
                        {PROFILE.email}
                    </a>
                </span>
            </p>
        </Section>
    );
};

export default Services;
