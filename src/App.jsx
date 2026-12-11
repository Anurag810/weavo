import { useEffect, useState } from "react";
import { WeaveProvider, SchemaRenderer, WeavoAppProvider, useWeavoApp } from "./runtime";
import { ThemeProvider } from "./core/themes";
import { fetchWeavoApp } from "./runtime/fetchWeavoApp.js";
import "./scss-core/app.scss";

function AppShell() {
  const { activeWeave, loading, error, weavoApp } = useWeavoApp();

  if (loading && !activeWeave) {
    return <div className="App weavo-app">Loading…</div>;
  }

  if (error && !activeWeave) {
    return (
      <div className="App weavo-app">
        <p>Could not load weave. Is the API running?</p>
        <p>
          <code>npm run serve</code>
        </p>
        <pre>{error}</pre>
      </div>
    );
  }

  if (!activeWeave) {
    return <div className="App weavo-app">Loading weave…</div>;
  }

  return (
    <WeaveProvider weave={activeWeave} weavoApp={weavoApp} key={activeWeave.id}>
      <div className="App weavo-app">
        <SchemaRenderer />
      </div>
    </WeaveProvider>
  );
}

const App = () => {
  const [weavoApp, setWeavoApp] = useState(null);
  const [bootError, setBootError] = useState(null);

  useEffect(() => {
    fetchWeavoApp()
      .then(setWeavoApp)
      .catch((err) => {
        console.error("[Weavo] Failed to load WeavoApp:", err);
        setBootError(err.message);
      });
  }, []);

  if (bootError) {
    return (
      <ThemeProvider defaultTheme="light">
        <div className="App weavo-app">
          <p>Could not load WeavoApp manifest. Is the API running?</p>
          <p>
            <code>npm run serve</code>
          </p>
          <pre>{bootError}</pre>
        </div>
      </ThemeProvider>
    );
  }

  if (!weavoApp) {
    return (
      <ThemeProvider defaultTheme="light">
        <div className="App weavo-app">Loading WeavoApp…</div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider defaultTheme="light">
      <WeavoAppProvider weavoApp={weavoApp}>
        <AppShell />
      </WeavoAppProvider>
    </ThemeProvider>
  );
};

export default App;
