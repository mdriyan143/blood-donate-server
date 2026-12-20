import { createRequire } from "node:module";

// Source: https://github.com/nuhil/bangladesh-geocode (MIT)
const require = createRequire(import.meta.url);
export const districts = require("../../data/geo.json");

export const isValidLocation = (district, upazila) =>
  districts.some((d) => d.name === district && d.upazilas.includes(upazila));
