'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const inv = (c, ...a) => ipcRenderer.invoke(c, ...a);
contextBridge.exposeInMainWorld('api', {
  info: () => inv('app:info'),
  getSettings: () => inv('settings:get'),
  setSettings: (p) => inv('settings:set', p),
  choose: () => inv('exe:choose'),
  describe: (exe) => inv('exe:describe', exe),
  openFolder: (exe) => inv('exe:openFolder', exe),
  chooseOriginal: () => inv('orig:choose'),
  scan: () => inv('scan:run'),
  describeRange: (off, len) => inv('range:describe', off, len),
  apply: (id) => inv('patch:apply', id),
  remove: (id) => inv('patch:remove', id),
  problems: () => inv('solve:list'),
  solve: (picks) => inv('solve:apply', picks),
  undo: () => inv('exe:undo'),
  restoreBackup: () => inv('exe:restoreBackup'),
  addPatchFile: () => inv('patchfile:add'),
  forgetPatchFile: (id) => inv('patchfile:remove', id),
  exportPatch: (id) => inv('patch:export', id),
  exportUnknown: (offs) => inv('unknown:export', offs),
  saveReport: () => inv('report:save'),
  onMenu: (fn) => ipcRenderer.on('menu', (_e, a) => fn(a)),
  onAsk: (fn) => ipcRenderer.on('ask', (_e, q) => fn(q)),
  answer: (id, r) => ipcRenderer.send('ask:answer:' + id, r),
});
