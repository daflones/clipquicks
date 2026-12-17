import {useEffect, useState} from 'react';
import {LandingPage} from './pages/LandingPage';
import {DashboardPage} from './pages/DashboardPage';
import {EditorPage} from './pages/EditorPage';
import {PlansAdminPage} from './pages/PlansAdminPage';
import {LoginPage} from './pages/LoginPage';
import {NewProjectPage} from './pages/NewProjectPage';
import {SettingsPage} from './pages/SettingsPage';

function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const onHash = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return hash.replace(/^#/, '') || '/';
}

export function App() {
  const route = useHashRoute();
  if (route.startsWith('/editor')) return <EditorPage route={route} />;
  if (route.startsWith('/novo')) return <NewProjectPage route={route} />;
  if (route.startsWith('/configuracoes')) return <SettingsPage />;
  if (route.startsWith('/dashboard')) return <DashboardPage />;
  if (route.startsWith('/admin')) return <PlansAdminPage />;
  if (route.startsWith('/entrar')) return <LoginPage mode="entrar" />;
  if (route.startsWith('/cadastro')) return <LoginPage mode="cadastro" />;
  return <LandingPage />;
}
