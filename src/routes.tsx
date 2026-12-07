import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router';

import App from './App.tsx';
import { NotFound } from './pages/NotFound.tsx';
import RainyDays from './pages/RainyDays.tsx';
import PostWall from './pages/PostWall.tsx';
// The markdown renderer and its highlighter are a quarter of the bundle, and only a post needs them.
const Blog = lazy(() => import('./pages/Blog.tsx'));
// PowerFlex is parked: uncomment this and its route below to bring it back.
// import PowerFlex from './pages/PowerFlex.tsx';

export const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/" element={<App />} />
            <Route
                path="blogs/:title"
                element={
                    <Suspense>
                        <Blog />
                    </Suspense>
                }
            />
            <Route path="/rainydays" element={<RainyDays />} />
            <Route path="/postwall" element={<PostWall />} />
            {/* <Route path="/powerflex" element={<PowerFlex />} /> */}

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
};
