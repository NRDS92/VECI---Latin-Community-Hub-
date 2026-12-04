const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, "../../src/shared/ui/primitives"),
  path.resolve(__dirname, "../../../../assets/brand/fonts"),
];
module.exports = config;
