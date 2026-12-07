import { Link } from 'react-router';
import { PROFILE } from './data';
import { Rule } from '../features/thread';

const FootEnd = () => {
    return (
        <footer className="wrap">
            <div className="footend mono">
                <Rule />
                <span>© 2026 {PROFILE.name}</span>
                <span>Built with React · Hosted on GitHub Pages</span>
                <Link to="/#top">Back to top ↑</Link>
            </div>
        </footer>
    );
};

export default FootEnd;
