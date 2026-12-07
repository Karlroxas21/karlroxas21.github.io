import { LINKS, PROFILE } from './data';
import ExtIcon from './ExtIcon';
import Section from './Section';
import { Rule } from '../features/thread';
import { useAnalytics } from '../hooks/use-analytics';

const LABELS: Record<string, string> = {
    email: 'Email',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    resume: 'Résumé',
};

const Contact = () => {
    const { trackEvent } = useAnalytics();
    const rows = Object.keys(LABELS).flatMap(k => LINKS.filter(l => l.k === k));

    return (
        <Section id="contact" title="Contact" end>
            <p className="display">
                Got something <span className="messy">messy</span>?{' '}
                <a href={`mailto:${PROFILE.email}`} onClick={() => trackEvent('Click Email', 'Contact', 'hello')}>
                    Say hello
                </a>
                .
            </p>
            <ul className="rows rows--tight">
                {rows.map(l => (
                    <li className="row--split" key={l.k}>
                        <Rule />
                        <span className="mono">{LABELS[l.k]}</span>
                        <p>
                            {l.k === 'resume' ? (
                                <a
                                    href={l.href}
                                    download
                                    onClick={() => trackEvent(`Click ${l.k}`, 'Contact Links', l.href)}>
                                    {l.v}
                                </a>
                            ) : (
                                <a
                                    href={l.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => trackEvent(`Click ${l.k}`, 'Contact Links', l.href)}>
                                    {l.v}
                                    {l.k !== 'email' && <ExtIcon />}
                                </a>
                            )}
                        </p>
                    </li>
                ))}
            </ul>
        </Section>
    );
};

export default Contact;
