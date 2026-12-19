const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Only the browser preview needs this: expo-sqlite runs as WebAssembly with SharedArrayBuffer.
config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

// The body diagram library gets plain SVG elements in the browser, see the file itself for why.
config.resolver.resolveRequest = (context, moduleName, platform) =>
  platform === 'web' &&
  moduleName === 'react-native-svg' &&
  context.originModulePath.includes('react-native-body-highlighter')
    ? { type: 'sourceFile', filePath: path.join(__dirname, 'src/web/body-diagram-svg.tsx') }
    : context.resolveRequest(context, moduleName, platform);

module.exports = config;
