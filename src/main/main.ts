import { app } from "electron";
import path from "node:path";
import { ApplicationMenu } from "./applicationMenu";
import { applyTheme } from "./applyTheme";
import { ClaudeCli } from "./claudeCli";
import { registerIpcHandlers } from "./ipcHandlers";
import { ProjectWatchers } from "./projectWatchers";
import { ProjectWindows } from "./projectWindows";
import { RecentEntriesStore } from "./recentEntriesStore";
import { SettingsStore } from "./settingsStore";

function findBundledClaudeExecutable(): string {
  const packageFile = require.resolve("@anthropic-ai/claude-code/package.json");
  return path.join(path.dirname(packageFile), "bin", "claude.exe");
}

app.whenReady().then(async () => {
  const settingsStore = new SettingsStore(path.join(app.getPath("userData"), "settings.json"));
  applyTheme(await settingsStore.get());
  const recentEntriesFile = path.join(app.getPath("userData"), "recent-entries.json");
  const recentEntries = new RecentEntriesStore(recentEntriesFile, settingsStore);
  const projectWindows = new ProjectWindows(settingsStore);
  const applicationMenu = new ApplicationMenu(recentEntries, settingsStore, projectWindows);
  const [latestEntry] = await recentEntries.list();
  projectWindows.create(latestEntry);
  await applicationMenu.refresh();
  registerIpcHandlers(
    recentEntries,
    applicationMenu,
    settingsStore,
    projectWindows,
    new ProjectWatchers(),
    new ClaudeCli(findBundledClaudeExecutable()),
  );
});

app.on("window-all-closed", () => {
  app.quit();
});
