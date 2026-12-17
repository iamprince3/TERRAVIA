import { EngineeringWorkspace } from './components/EngineeringWorkspace';
import { LoadingScreen } from './components/LoadingScreen';
import { SceneHUD } from './components/SceneHUD';
import { ScrollChoreography } from './components/ScrollChoreography';
import { TopBar } from './components/TopBar';
import { TerraviaCanvas } from './scene/TerraviaCanvas';

import { useTerraviaStore } from './state/useTerraviaStore';

export function App() {
  const engineeringOpen = useTerraviaStore((s) => s.engineeringOpen);

  return (
    <div className={`terravia-root ${engineeringOpen ? 'has-drawer' : ''}`}>
      <TerraviaCanvas />
      <ScrollChoreography />
      <TopBar />
      <SceneHUD />
      <EngineeringWorkspace />
      <LoadingScreen />
    </div>
  );
}

export default App;
