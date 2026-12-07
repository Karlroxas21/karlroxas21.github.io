import { NOW_ITEMS, REPOS } from './data';
import ExtIcon from './ExtIcon';
import Section from './Section';
import { Rule } from '../features/thread';
import { useAnalytics } from '../hooks/use-analytics';

const NowOss = () => {
    const { trackEvent } = useAnalytics();
    return (
        <>
            <Section id="now" title="Now">
                <ul className="rows rows--tight">
                    {NOW_ITEMS.map(n => (
                        <li className="row--split" key={n.v}>
                            <Rule />
                            <span className="mono">{n.k}</span>
                            <p>
                                {n.v}. <span className="dim">{n.note}</span>
                            </p>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="oss" title="Open Source">
                <ul className="rows">
                    {REPOS.map(r => (
                        <li className="row--split" key={r.name}>
                            <Rule />
                            <span className="mono">{r.lang}</span>
                            <div>
                                <h3 className="row__title">
                                    {r.link ? (
                                        <a
                                            href={r.link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={() => trackEvent(`Open Repo ${r.name}`, 'OSS', r.link)}>
                                            <span className="co">karlroxas21/</span>
                                            {r.name}
                                            <ExtIcon />
                                        </a>
                                    ) : (
                                        <>
                                            <span className="co">karlroxas21/</span>
                                            {r.name}
                                        </>
                                    )}
                                </h3>
                                <p className="row__desc">{r.desc}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </Section>
        </>
    );
};

export default NowOss;
