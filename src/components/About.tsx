import { ABOUT } from './data';
import Section from './Section';

const About = () => {
    return (
        <Section id="about" title="About">
            <p className="lede">{ABOUT.lede}</p>
            {ABOUT.cols.map((c, i) => (
                <p key={i} className={`prose${i > 0 ? ' dim' : ''}`}>
                    {c}
                </p>
            ))}
            <dl className="kv">
                {ABOUT.stats.map(s => (
                    <div key={s.k}>
                        <dt className="mono">{s.k}</dt>
                        <dd>{s.v}</dd>
                    </div>
                ))}
            </dl>
        </Section>
    );
};

export default About;
