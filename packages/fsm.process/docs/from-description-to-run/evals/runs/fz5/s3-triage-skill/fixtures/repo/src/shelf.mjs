import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const load = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : []);
export const save = (file, books) => writeFileSync(file, `${JSON.stringify(books, null, 2)}\n`);

export function add(books, { isbn, title, year }) {
  const digits = isbn.replaceAll("-", "");
  if (!/^(\d{9}[\dX]|\d{13})$/.test(digits)) throw new Error(`not an ISBN: ${isbn}`);
  if (books.some((b) => b.isbn === digits)) throw new Error(`already on the shelf: ${isbn}`);
  return [...books, { isbn: digits, title, year: Number(year) }];
}

export function remove(books, isbn) {
  const digits = isbn.replaceAll("-", "");
  if (!books.some((b) => b.isbn === digits)) throw new Error(`not on the shelf: ${isbn}`);
  return books.filter((b) => b.isbn !== digits);
}

export const search = (books, words) =>
  books.filter((b) => b.title.toLowerCase().includes(words.toLowerCase()));

export function sortBooks(books, key = "title") {
  if (key !== "title" && key !== "year") throw new Error(`cannot sort by ${key}`);
  return [...books].sort((a, b) => (key === "year" ? a.year - b.year : a.title.localeCompare(b.title)));
}
