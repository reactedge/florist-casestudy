module.exports = {
  apps: [
    {
      name: process.env.CONTACT_APP_NAME || "poppy-and-fern-contact",
      cwd: __dirname,
      script: "src/index.ts",
      interpreter: "node",
      node_args: "--import tsx",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
