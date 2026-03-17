import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { AuditHub } from './pages/AuditHub';
import { Landing } from './pages/Landing';

function App() {
  const [activePage, setActivePage] = useState('landing');
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const navigateToProject = (id) => {
    setSelectedProjectId(id);
    setActivePage('project-detail');
  };

  const renderPage = () => {
    switch (activePage) {
      case 'landing':
        return <Landing onGetStarted={() => setActivePage('dashboard')} />;
      case 'dashboard':
        return <Home onSelectProject={navigateToProject} />;
      case 'projects':
        return <Projects onSelectProject={navigateToProject} />;
      case 'project-detail':
        return <ProjectDetail projectId={selectedProjectId} onBack={() => setActivePage('projects')} />;
      case 'audit':
        return <AuditHub />;
      case 'timeline':
        return (
          <div className="max-w-7xl mx-auto py-20 text-center">
            <h2 className="text-2xl font-bold mb-4">Global Infrastructure Timeline</h2>
            <p className="text-gray-500 max-w-lg mx-auto">This view accumulates all events across the institution. For project-specific timelines, visit the project workspace.</p>
          </div>
        );
      default:
        return <Home onSelectProject={navigateToProject} />;
    }
  };

  if (activePage === 'landing') {
    return renderPage();
  }

  return (
    <Layout activePage={activePage} setActivePage={setActivePage}>
      {renderPage()}
    </Layout>
  );
}

export default App;
