# Frontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.22.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

The dashboard uses AdminLTE 4 with Bootstrap, bundled locally through npm. Start the ASP.NET Core API first and configure its database and JWT key as described in the parent README.

## Transaksi Penjualan

- **Master Barang** supports create, read, update, and delete through the REST API, with search, category filtering, sorting, and checkbox-based bulk delete.
- **Form Penjualan** filters available items by category, calculates subtotal and 2.5% PPN, and saves the selected payment method (Tunai, Transfer, or QRIS). The API recalculates and stores totals on every create or update.
- **Daftar Penjualan** supports search, sorting, individual delete, and bulk delete. Each transaction also has a printable receipt.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
