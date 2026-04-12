import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { AuditHub } from './pages/AuditHub';
import { Landing } from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Timeline from './pages/Timeline';
import { useAuth } from './context/AuthContext';

function App() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('landing');
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  if (loading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading session...</div>;

  const navigateToProject = (id) => {
    setSelectedProjectId(id);
    setActivePage('project-detail');
  };

  if (!user && activePage !== 'login' && activePage !== 'signup') {
    return <Landing onGetStarted={() => setActivePage('login')} />;
  }

  if (!user && activePage === 'login') return <Login onSuccess={() => setActivePage('dashboard')} onSignup={() => setActivePage('signup')} />;
  if (!user && activePage === 'signup') return <Signup onSuccess={() => setActivePage('dashboard')} onLogin={() => setActivePage('login')} />;

  const renderPage = () => {
    switch (activePage) {
      case 'landing': return <Landing onGetStarted={() => setActivePage('dashboard')} />;
      case 'dashboard': return <Home onSelectProject={navigateToProject} />;
      case 'projects': return <Projects onSelectProject={navigateToProject} />;
      case 'project-detail': return <ProjectDetail projectId={selectedProjectId} onBack={() => setActivePage('projects')} />;
      case 'audit': return <AuditHub />;
      case 'timeline': return <Timeline />;
      default: return <Home onSelectProject={navigateToProject} />;
    }
  };

  if (activePage === 'landing') {
    return renderPage();
  }

  return (
    <Layout activePage={activePage} setActivePage={setActivePage} onNavigate={navigateToProject}>
      {renderPage()}
    </Layout>
  );
}

export default App;
