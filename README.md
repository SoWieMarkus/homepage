# Homepage

A personal homepage showcasing my projects and professional experience. Built with [Angular](https://angular.dev/) and designed to be easily customizable through JSON configuration files. The site features a multi-language CV system, project portfolio, and responsive design. You can checkout my website at [https://sowiemark.us](https://sowiemark.us).

## Features

- Configure your profile, work experience, education, and skills through JSON files
- Built-in internationalization with easy-to-manage translation files
- Showcase your projects with descriptions, images, and tech stacks

Check out the [Configuration Guide](docs/config.md) to learn how to set up your own CV and content.

## Quick Start

### Development

Start a local development server:

```bash
npm install
ng serve
```

Open [http://localhost:4200/](http://localhost:4200/) to view the site. Changes to source files will automatically reload the page.

### Production Build

Build optimized production assets:

```bash
ng build
```

Build artifacts are stored in the `dist/` directory.

## Docker Deployment

Run the application in a containerized environment with Nginx:

```bash
# Build the image
docker build -t homepage .

# Run the container
docker run -p 8080:80 homepage
```

Visit [http://localhost:8080/](http://localhost:8080/) to see your deployed site.

## Resources

- [Angular CLI Documentation](https://angular.dev/tools/cli)
- [Angular Documentation](https://angular.io/docs)
