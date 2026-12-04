const appConfig = require("../../jest.config");
const { themes } = require("@veci/design-tokens/native");

module.exports = {
  ...appConfig,
  moduleNameMapper: { "\\.ttf$": "<rootDir>/fontAssetMock.cjs" },
  globals: { pilotTokenThemes: themes },
  testMatch: ["**/*.regression.tsx"],
};
