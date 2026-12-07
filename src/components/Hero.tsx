import { useEffect, useState } from 'react';
import { PROFILE } from './data';
import { Knot, Rule } from '../features/thread';
import { useAnalytics } from '../hooks/use-analytics';

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: PROFILE.tz });

const Hero = () => {
    const { trackEvent } = useAnalytics();
    const [time, setTime] = useState(() => clock.format(new Date()));

    useEffect(() => {
        const id = setInterval(() => setTime(clock.format(new Date())), 20_000);
        return () => clearInterval(id);
    }, []);

    return (
        <section className="hero" id="top">
            <Knot />
            <div className="wrap">
                <div className="hero__band" />
                <div className="hero__body">
                    {/* Where the thread comes out of the tangle, and the first node on it. */}
                    <i className="node" data-thread-end aria-hidden="true" />
                    <div className="hero__who mono">
                        <h1>{PROFILE.name}</h1>
                        <span>{PROFILE.role}</span>
                    </div>
                    <p className="display">{PROFILE.tagline}</p>
                    <p className="hero__sub">{PROFILE.sub}</p>

                    <div className="facts">
                        <Rule />
                        <dl>
                            <div>
                                <dt className="mono">Status</dt>
                                <dd>{PROFILE.status}</dd>
                            </div>
                            <div>
                                <dt className="mono">Based</dt>
                                <dd>
                                    {PROFILE.location}{' '}
                                    <span className="dim num">
                                        · {time} {PROFILE.timezone}
                                    </span>
                                </dd>
                            </div>
                            <div>
                                <dt className="mono">Industries</dt>
                                <dd>{PROFILE.industries.join(' · ')}</dd>
                            </div>
                            <div>
                                <dt className="mono">Contact</dt>
                                <dd>
                                    <a
                                        href={`mailto:${PROFILE.email}`}
                                        onClick={() => trackEvent('Click Email', 'Hero', 'facts')}>
                                        {PROFILE.email}
                                    </a>
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
