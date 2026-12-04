import { app } from "electron";
import path from "node:path";
import { ApplicationMenu } from "./windows/applicationMenu";
import { applyTheme } from "./windows/applyTheme";
import { ClaudeCli } from "./claude/claudeCli";
import { registerIpcHandlers } from "./ipc/ipcHandlers";
import { ProjectWatchers } from "./git/projectWatchers";
import { ProjectWindows } from "./windows/projectWindows";
import { AttachmentStore } from "./storage/attachmentStore";
import { RecentEntriesStore } from "./storage/recentEntriesStore";
import { SettingsStore } from "./storage/settingsStore";

function findBundledClaudeExecutable(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "claude.exe");
  }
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
  const attachmentStore = new AttachmentStore(path.join(app.getPath("temp"), "reviewer-attachments"));
  registerIpcHandlers(
    recentEntries,
    applicationMenu,
    settingsStore,
    projectWindows,
    new ProjectWatchers(),
    new ClaudeCli(findBundledClaudeExecutable(), attachmentStore.directory),
    attachmentStore,
  );
  const [latestEntry] = await recentEntries.list();
  projectWindows.create(latestEntry);
  await applicationMenu.refresh();
});

app.on("window-all-closed", () => {
  app.quit();
});
