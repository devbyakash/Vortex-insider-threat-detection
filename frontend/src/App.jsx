import { BrowserRouter as Router, Routes, Route, useParams } from 'react-router-dom';
import { Shell } from './components/Layout/Layout';
import Dashboard from './pages/Dashboard';
import Alerts from './pages/Alerts';
import EventDetail from './pages/EventDetail';
import Users from './pages/Users';
import UserProfile from './pages/UserProfile';
import Analytics from './pages/Analytics';
import Trajectories from './pages/Trajectories';
import Chains from './pages/Chains';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

// The key starts the page fresh for each user or event
const UserRoute = () => { const { userId } = useParams(); return <UserProfile key={userId} userId={userId} />; };
const EventRoute = () => { const { eventId } = useParams(); return <EventDetail key={eventId} eventId={eventId} />; };

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/event/:eventId" element={<EventRoute />} />
          <Route path="/users" element={<Users />} />
          <Route path="/user/:userId" element={<UserRoute />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/trajectories" element={<Trajectories />} />
          <Route path="/chains" element={<Chains />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
