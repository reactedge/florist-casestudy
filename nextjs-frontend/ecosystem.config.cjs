const { loadEnvFile } = require("node:process");
const { join } = require("node:path");

loadEnvFile(join(__dirname, ".env"));

module.exports = {
  apps: [
    {
      name: process.env.APP_NAME,
      cwd: __dirname,
      script: "pnpm",
      interpreter: "none",
      args: "start",
      env: {
        NODE_ENV: "production",
        PORT: process.env.PORT,
      },
    },
  ],
};
