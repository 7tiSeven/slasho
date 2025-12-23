import { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import LandingPage from './pages/LandingPage';
import MeetingBrowser from './pages/MeetingBrowser';
import MeetingLobby from './pages/MeetingLobby';
import MeetingRoom from './pages/MeetingRoom';
import Meeting from './pages/Meeting';
import CreateMeetingWizard from './components/wizard/CreateMeetingWizard';

function AppContent() {
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const navigate = useNavigate();

  const handleCreateMeeting = () => {
    setIsWizardOpen(true);
  };

  const handleWizardClose = () => {
    setIsWizardOpen(false);
  };

  const handleWizardComplete = (meetingId: string) => {
    setIsWizardOpen(false);
    navigate(`/meeting/${meetingId}/lobby`);
  };

  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage onCreateMeeting={handleCreateMeeting} />} />
        <Route path="/meetings" element={<MeetingBrowser />} />
        <Route path="/meeting/:id/lobby" element={<MeetingLobby />} />
        <Route path="/meeting/:id/room" element={<MeetingRoom />} />
        <Route path="/meeting/:id" element={<Meeting />} />
      </Routes>
      <CreateMeetingWizard
        isOpen={isWizardOpen}
        onClose={handleWizardClose}
        onComplete={handleWizardComplete}
      />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
