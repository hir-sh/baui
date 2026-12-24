import { type customers } from "../data/stats";

export type Person = (typeof customers)[number];
