# Legacy prototype (reference only)

These files predate the Next.js rewrite. They come from a vanilla-JS store that ran on the
Appwrite project shared with the parent music site.

- `js/config.js`: Appwrite endpoint, project and database IDs, upload worker URL, flat
  shipping rules (30.000 ₫ fee, free from 500.000 ₫), payment methods (COD, bank-transfer
  QR) and order statuses (`pending → confirmed → shipping → delivered / cancelled`).
- `js/demo-data.js`: invented demo products, with a shape that includes sale price,
  flash-sale end time, stock, sold count and rating.

What carries forward is in `ARCHITECTURE.md` under "Legacy". These files are not imported,
built or linted. Delete the folder once phase 4 (checkout) has absorbed the rules above.
