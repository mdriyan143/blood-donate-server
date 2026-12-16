import { startMockServices } from "./mockServices.js";

await startMockServices();
console.log("Mock Stripe and ImgBB listening on http://127.0.0.1:4570");
