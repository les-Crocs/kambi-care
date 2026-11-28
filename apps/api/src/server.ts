import { createAppInstance } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const instance = createAppInstance();

instance.init().then(() => {
  instance.app.listen(port, () => {
    console.log(`camp-care api listening on http://localhost:${port}`);
  });
}).catch((err) => {
  console.error("Failed to initialize camp-care api:", err);
  process.exit(1);
});
