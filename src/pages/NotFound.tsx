import { Link, useNavigate } from 'react-router';
import Chrome from '../components/Chrome';
import { Knot } from '../features/thread';
import { useTheme } from '../providers/theme-context';

export const NotFound = () => {
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    return (
        <div className="site">
            <Chrome theme={theme} onToggleTheme={toggleTheme} />
            <main className="lost">
                <Knot lost />
                <div className="wrap">
                    <div className="lost__body">
                        <i className="node" data-thread-end aria-hidden="true" />
                        <p className="mono">404 · Page not found</p>
                        <h1 className="display">This thread leads nowhere.</h1>
                        <p className="lost__links mono">
                            <Link className="link" to="/">
                                Back to the start
                            </Link>
                            <button className="link mono" onClick={() => navigate(-1)}>
                                Go back a step
                            </button>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
};
