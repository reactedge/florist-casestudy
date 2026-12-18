module.exports = {
    apps: [
        {
            name: "poppy-and-fern",
            cwd: "/var/www/flrist-casestudy/nextjs-frontend",
            script: "pnpm",
            interpreter: "none",
            args: "start",
            env: {
                NODE_ENV: "production",
                PORT: 3007,
            },
        },
    ],
};
