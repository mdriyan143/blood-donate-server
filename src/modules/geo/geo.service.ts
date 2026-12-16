import { createRequire } from "node:module";

interface District {
  name: string;
  upazilas: string[];
}

// Source: https://github.com/nuhil/bangladesh-geocode (MIT)
const require = createRequire(import.meta.url);
export const districts = require("../../data/geo.json") as District[];

export function isValidLocation(district: string, upazila: string): boolean {
  return districts.some((d) => d.name === district && d.upazilas.includes(upazila));
}
