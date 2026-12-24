import { createContext, useContext } from 'react';

/** What the editor's panels can ask the workspace to do: { mode, pages, run(action), openLine(issue) } */
const ToolsContext = createContext(null);
export const ToolsProvider = ToolsContext.Provider;
export const useTools = () => useContext(ToolsContext);
