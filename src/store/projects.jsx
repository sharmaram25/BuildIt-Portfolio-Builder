import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as storage from '../lib/storage';
import { createProject, duplicateProject, importProject, normalizeProject, takeLegacyProjects } from '../lib/projects';
import { isJsonResume, fromJsonResume } from '../lib/jsonresume';

const ProjectsContext = createContext(null);

export function ProjectsProvider({ children }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const refresh = useCallback(async () => {
    let list;
    try {
      list = await storage.listProjects();
    } catch (err) {
      console.error(err);
      setLoadError(true);
      return;
    }
    setLoadError(false);
    setProjects(list.map((p) => { try { return normalizeProject(p); } catch { return null; } }).filter(Boolean));
  }, []);

  useEffect(() => {
    (async () => {
      // Recover anything saved by the previous version of the app
      const legacy = takeLegacyProjects();
      for (const p of legacy) await storage.saveProject(p).catch((err) => console.error('Couldn’t recover older work', err));
      await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  const upsertLocal = (p) => setProjects((list) => [p, ...list.filter((x) => x.id !== p.id)].sort((a, b) => b.updatedAt - a.updatedAt));

  const api = useMemo(
    () => ({
      projects,
      loading,
      loadError,
      refresh,
      async create(opts) {
        const p = createProject(opts);
        await storage.saveProject(p);
        upsertLocal(p);
        storage.requestPersistence();
        return p;
      },
      async save(p) {
        await storage.saveProject(p);
        upsertLocal(p);
        return p;
      },
      async duplicate(id) {
        const src = projects.find((x) => x.id === id) || (await storage.getProject(id));
        if (!src) throw new Error('Portfolio not found');
        const p = duplicateProject(src);
        await storage.saveProject(p);
        upsertLocal(p);
        return p;
      },
      async rename(id, name) {
        const src = projects.find((x) => x.id === id);
        if (!src) return;
        const p = { ...src, name, updatedAt: Date.now() };
        await storage.saveProject(p);
        upsertLocal(p);
      },
      async remove(id) {
        await storage.deleteProject(id);
        // Drop its version history unless the deletion is undone shortly
        setTimeout(async () => { if (!(await storage.getProject(id))) storage.deleteSnapshotsFor(id); }, 10000);
        setProjects((list) => list.filter((x) => x.id !== id));
      },
      async restore(p) {
        await storage.saveProject(p);
        upsertLocal(p);
      },
      async importText(text) {
        let parsed = null;
        try {
          parsed = JSON.parse(text);
        } catch {
          /* importProject reports invalid JSON */
        }
        const p = isJsonResume(parsed) ? fromJsonResume(parsed) : importProject(text);
        await storage.saveProject(p);
        upsertLocal(p);
        return p;
      },
      async importProjectObject(raw, name) {
        const p = normalizeProject(raw);
        p.id = createProject().id;
        if (name) p.name = name;
        p.updatedAt = Date.now();
        await storage.saveProject(p);
        upsertLocal(p);
        return p;
      },
      get: (id) => storage.getProject(id).then((p) => (p ? normalizeProject(p) : null)),
    }),
    [projects, loading, loadError, refresh]
  );

  return <ProjectsContext.Provider value={api}>{children}</ProjectsContext.Provider>;
}

export function useProjects() {
  return useContext(ProjectsContext);
}
