# CV Configuration Guide

This guide walks you through customizing the CV section of your Angular homepage. The configuration uses a JSON-based system with multi-language support, making it straightforward to maintain your professional profile.

## Table of Contents

- [Quick Start](#quick-start)
- [File Structure](#file-structure)
- [Configuration Files](#configuration-files)
- [Profile Setup](#profile-setup)
- [Skills Management](#skills-management)
- [Projects](#projects)
- [Work Experience](#work-experience)
- [Education](#education)
- [Language Support](#language-support)

---

## Quick Start

The main configuration file is located at:

```bash
public/cv/cv.json
```

Translation files are at:

```bash
public/locale/en.json
public/locale/de.json
```

To see your changes:

```bash
npm install
ng serve
```

Open [http://localhost:4200/](http://localhost:4200/) to view your updated CV.

## File Structure

```bash
public/
├── cv/
│   ├── cv.json                    # Main CV configuration
│   ├── flags/
│   │   ├── de.jpg                 # Language flag icons
│   │   └── en.jpg
│   ├── icons/
│   │   ├── angular.svg            # Skill icons
│   │   ├── docker.svg
│   │   └── typescript.svg
│   └── images/
│       └── default.jpg            # Profile & project images
└── locale/
    ├── en.json                    # English translations
    └── de.json                    # German translations
```

## Configuration Files

The main configuration file is `public/cv/cv.json`. This JSON file defines the structure of your CV. It uses translation keys (like `"profile.current-role"`) that map to actual text in the language files. They allow you to maintain multiple languages easily. The actual text is stored in `public/locale/en.json` and `public/locale/de.json`. However, you can also use different language files if you want to support more languages. See chapter [Language Support](#language-support) for details.

## Profile Setup

In [cv.json](public/cv/cv.json), update the `profile` section:

```json
"profile": {
    "name": "John Doe",
    "title": "profile.current-role",
    "socials": {
        "email": "john.doe@example.com",
        "linkedin": "https://www.linkedin.com/in/johndoe",
        "github": "https://github.com/johndoe"
    },
    "picture": "cv/images/default.jpg",
    "importantSkills": [
        "docker",
        "typescript",
        "angular"
    ]
}
```

| Field | Type | Description |
| ------- | ------ | ------------- |
| `name` | string | Your full name (displayed directly, not a translation key) |
| `title` | string | Translation key for your current role |
| `socials` | object | Optional links to your social profiles (remove any you don't want) |
| `picture` | string | Path to your profile image |
| `importantSkills` | array | Array of skill IDs to highlight (must match skill keys defined below) |

You can include any combination of these:

```json
"socials": {
    "email": "your.email@example.com",          // Shows mail icon
    "linkedin": "https://linkedin.com/in/you",  // Shows LinkedIn icon
    "github": "https://github.com/yourusername" // Shows GitHub icon
}
```

To hide a social link, simply remove it or set it to `null`.

## Skills Management

Skills are defined as key-value pairs in the `skills` object:

```json
"skills": {
    "angular": {
        "name": "Angular",
        "icon": "cv/icons/angular.svg",
        "experience": 3,
        "category": ["frontend"]
    },
    "docker": {
        "name": "Docker",
        "icon": "cv/icons/docker.svg",
        "experience": 2,
        "category": ["devops"]
    }
}
```

1. Add an entry to the `skills` object with a unique key (e.g., `"react"`)
2. Set the display name
3. Add an icon file to `public/cv/icons/`
4. Specify years of experience
5. Assign categories (e.g., `["frontend"]`, `["backend"]`, `["devops"]`)

## Projects

Projects showcase your work with detailed information:

```json
"projects": [
    {
        "startDate": "2025-05-01",
        "title": "projects.example.title",
        "description": "projects.example.description",
        "thumbnail": "cv/images/default.jpg",
        "repository": "https://github.com/",
        "url": "https://example.com",
        "type": "projects.example.type",
        "skills": [
            "docker",
            "angular",
            "typescript"
        ]
    }
]
```

| Field | Required | Type | Description |
| ------- | ---------- | ------ | ------------- |
| `startDate` | ✓ | string | Start date in `YYYY-MM-DD` format |
| `endDate` | | string | Optional end date (omit for ongoing projects) |
| `title` | ✓ | string | Translation key for project name |
| `description` | ✓ | string | Translation key for detailed description |
| `thumbnail` | ✓ | string | Path to project image |
| `repository` | | url | Optional link to source code |
| `url` | | url | Optional link to live demo/website |
| `type` | ✓ | string | Translation key for project type/category |
| `skills` | ✓ | array | Array of skill IDs used in this project |

1. Add a new object to the `projects` array
2. Create corresponding translation entries in language files
3. Add a thumbnail image to `public/cv/images/`
4. Reference skills by their IDs from the skills section

## Work Experience

Document your professional history:

```json
"workExperience": [
    {
        "startDate": "2025-05-01",
        "role": "work.example.role",
        "company": "work.example.company",
        "description": "work.example.description",
        "location": "common.location.berlin",
        "skills": [
            "docker",
            "angular",
            "typescript"
        ]
    }
]
```

| Field | Required | Type | Description |
| ------- | ---------- | ------ | ------------- |
| `startDate` | ✓ | string | Start date in `YYYY-MM-DD` format |
| `endDate` | | string | Optional end date (omit for current position) |
| `role` | ✓ | string | Translation key for your job title |
| `company` | ✓ | string | Translation key for company name |
| `description` | ✓ | string | Translation key for role description |
| `location` | ✓ | string | Translation key for work location |
| `skills` | ✓ | array | Array of skill IDs you used in this role |

- Current positions should not have an `endDate`
- Locations can be reused by defining them in `common.location` in translation files
- List multiple positions at the same company as separate entries

## Education

Detail your academic background:

```json
"education": [
    {
        "startDate": "2018-10-01",
        "endDate": "2023-09-30",
        "degree": "education.example-university.degree",
        "institution": "education.example-university.institution",
        "location": "common.location.dresden",
        "specialization": [
            {
                "title": "education.example-university.specialization.major.title",
                "description": "education.example-university.specialization.major.description"
            },
            {
                "title": "education.example-university.specialization.thesis.title",
                "description": "education.example-university.specialization.thesis.description"
            }
        ]
    }
]
```

| Field | Required | Type | Description |
| ------- | ---------- | ------ | ------------- |
| `startDate` | ✓ | string | Start date in `YYYY-MM-DD` format |
| `endDate` | | string | Graduation/end date (optional for ongoing) |
| `degree` | ✓ | string | Translation key for degree name |
| `institution` | ✓ | string | Translation key for school/university name |
| `location` | ✓ | string | Translation key for location |
| `specialization` | ✓ | array | Array of objects with additional details |

Use the specialization array to highlight:

- Major/minor fields of study
- Thesis topics
- Final grades
- Honors or awards
- Relevant coursework

Each entry has:

- **title**: Translation key for the heading
- **description**: Translation key for the details

---

## Language Support

### Fallback Language

Set the default language in [cv.json](public/cv/cv.json):

```json
"fallbackLanguage": "en"
```

### Available Languages

Define supported languages:

```json
"languages": [
    {
        "code": "de",
        "name": "German",
        "flag": "cv/flags/de.jpg"
    },
    {
        "code": "en",
        "name": "English",
        "flag": "cv/flags/en.jpg"
    }
]
```

1. Add an entry to the `languages` array
2. Create a new translation file: `public/locale/{code}.json`
3. Add a flag image: `public/cv/flags/{code}.jpg`
4. Copy the structure from an existing language file and translate all values

### Translation Files

Translation files use nested JSON structure. Here's an example from [en.json](public/locale/en.json):

```json
{
  "profile": {
    "greeting": "Hey! 👋",
    "introduction": "I am John Doe.",
    "current-role": "Developer @ Company Name"
  },
  "work": {
    "example": {
      "company": "Example Inc.",
      "role": "Software Engineer",
      "description": "Built awesome things..."
    }
  }
}
```

**Important:** Translation keys in [cv.json](public/cv/cv.json) must match the path in your translation files.

For example:

- `"work.example.role"` → `work.example.role` in JSON
- `"profile.current-role"` → `profile["current-role"]` in JSON

### Flag Icons

If adding a new language:

1. Add flag image to `public/cv/flags/`
2. Common format is JPG or PNG
3. Keep dimensions consistent (e.g., 32x32 or 64x64)

---

## Example: Adding a Complete Entry

Here's a full example of adding a new project with all necessary files:

**1. Update [cv.json](public/cv/cv.json):**

```json
"projects": [
    {
        "startDate": "2025-01-15",
        "endDate": "2025-03-01",
        "title": "projects.my-awesome-app.title",
        "description": "projects.my-awesome-app.description",
        "thumbnail": "cv/images/my-awesome-app.jpg",
        "repository": "https://github.com/yourusername/my-awesome-app",
        "url": "https://my-awesome-app.com",
        "type": "projects.my-awesome-app.type",
        "skills": ["react", "nodejs", "mongodb"]
    }
]
```

**2. Update [public/locale/en.json](public/locale/en.json):**

```json
"projects": {
    "my-awesome-app": {
        "title": "My Awesome App",
        "description": "A full-stack web application that helps users manage their tasks efficiently. Built with React, Node.js, and MongoDB.",
        "type": "Personal Project"
    }
}
```

**3. Update [public/locale/de.json](public/locale/de.json):**

```json
"projects": {
    "my-awesome-app": {
        "title": "Meine Tolle App",
        "description": "Eine Full-Stack-Webanwendung, die Nutzern hilft, ihre Aufgaben effizient zu verwalten. Entwickelt mit React, Node.js und MongoDB.",
        "type": "Persönliches Projekt"
    }
}
```

**4. Add Skills:**

```json
"skills": {
    "react": {
        "name": "React",
        "icon": "cv/icons/react.svg",
        "experience": 2,
        "category": ["frontend"]
    },
    "nodejs": {
        "name": "Node.js",
        "icon": "cv/icons/nodejs.svg",
        "experience": 2,
        "category": ["backend"]
    },
    "mongodb": {
        "name": "MongoDB",
        "icon": "cv/icons/mongodb.svg",
        "experience": 1,
        "category": ["database"]
    }
}
```

**4. Add images:**

```bash
public/cv/images/my-awesome-app.jpg
public/cv/icons/react.svg
public/cv/icons/nodejs.svg
public/cv/icons/mongodb.svg
```

Done! 🎉 Your new project will now appear on your CV.
