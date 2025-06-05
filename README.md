# Homepage

This is my personal homepage where I showcase my projects and CV. The site is built with [Angular](https://angular.dev/) and can be run locally for development or deployed using Docker.

---

## Features

- Project portfolio with detailed descriptions
- CV and background information
- Responsive UI built with Angular

---

## Getting Started

### Development

To start a local development server:

```bash
npm install
ng serve
```

Then open your browser at [http://localhost:4200/](http://localhost:4200/). The application will automatically reload if you change any source files.

### Building

To build the project for production:

```bash
ng build
```

The build artifacts will be stored in the `dist/` directory.

---

## Docker

You can build and run the application using Docker and Nginx.

### Build the Docker image

```bash
docker build -t homepage .
```

### Run the Docker container

```bash
docker run -p 8080:80 homepage
```

Then visit [http://localhost:8080/](http://localhost:8080/) in your browser.

---

## Code Scaffolding

To generate a new component:

```bash
ng generate component component-name
```

For a full list of schematics:

```bash
ng generate --help
```

---

## Testing

### Unit Tests

To execute unit tests with [Karma](https://karma-runner.github.io):

```bash
ng test
```

### End-to-End Tests

For end-to-end (e2e) testing (requires a configured e2e framework):

```bash
ng e2e
```

---

## Additional Resources

- [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli)
- [Angular Documentation](https://angular.io/docs)

---
