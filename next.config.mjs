export default {
  serverExternalPackages: ["playwright-core", "@sparticuz/chromium"],
  outputFileTracingIncludes: {
    "/api/catalog": ["./node_modules/@sparticuz/chromium/bin/**/*"],
  },
};
