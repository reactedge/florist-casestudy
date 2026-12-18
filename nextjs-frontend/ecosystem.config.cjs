module.exports = {
  apps: [{
    name: process.env.APP_NAME || "poppy-and-fern",
    cwd: __dirname,
    script: "pnpm",
    interpreter: "none",
    args: "start",
    env: { NODE_ENV: process.env.NODE_ENV || "production", PORT: process.env.PORT || 3000 },
  }],
};
