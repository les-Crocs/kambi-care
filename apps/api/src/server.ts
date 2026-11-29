try {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile();
  }
} catch {
  // Optional .env file
}

import { createAppInstance } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const instance = createAppInstance();

instance.init().then(() => {
  instance.app.listen(port, () => {
    console.log(`kambi-care api listening on http://localhost:${port}`);
  });
}).catch((err) => {
  console.error("Failed to initialize kambi-care api:", err);
  process.exit(1);
});
