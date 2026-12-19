import type { Book } from "../shared/types";
import { fenna } from "./fenna-rettet-den-mond";

/** All books on the shelf. To add a book: add its data file and list it here. */
export const BOOKS: Book[] = [fenna];

export function getBook(id: string): Book | undefined {
  return BOOKS.find((b) => b.id === id);
}
