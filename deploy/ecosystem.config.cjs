module.exports = {
  apps: [
    {
      name: "copilot",
      cwd: "/workspace_m/project/copilot",
      script: "server/index.ts",
      interpreter: "/opt/node22/bin/node",
      env: {
        NODE_ENV: "production",
        HOST: "127.0.0.1",
        PORT: "7732",
      },
      max_memory_restart: "300M",
    },
  ],
};
