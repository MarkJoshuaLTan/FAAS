'use strict';

const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('__FAAS_DESKTOP__', {
  isDesktop: true,
  platform: process.platform
});
