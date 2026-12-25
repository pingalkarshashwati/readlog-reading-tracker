# ReadLog – Personal Reading Tracker

**A Netflix-inspired platform for discovering, tracking and organising books.**

ReadLog is a personal reading tracker and book discovery platform designed to make managing a reading journey more engaging. Inspired by the browsing experience of streaming platforms, ReadLog combines a cinematic interface with practical book management features.

Explore popular books, discover your next read and maintain your personal digital library in one place.
<img width="1917" height="1198" alt="Screenshot 2026-12-20 162716" src="https://github.com/user-attachments/assets/38ac5bfc-d4f5-4f33-87cd-e3bb543d7b2f" />


## Features

### Online Book Search
- Search books by title, author or ISBN.
- Retrieve book information using the Open Library API.
- View book covers, authors and publication details.
- Add selected books directly to your personal library.
<img width="1917" height="1198" alt="Screenshot 2026-12-20 162953" src="https://github.com/user-attachments/assets/f00e5b40-cc86-4ae7-922e-6ae13aa33ea3" />
<img width="1917" height="1198" alt="Screenshot 2026-12-20 162946" src="https://github.com/user-attachments/assets/4dbf0772-f152-460c-a683-eb4339aa23a9" />


### Personal Library Management
- Add and organise books.
- Track reading status.
- Update reading progress.
- Edit and delete book entries.
- Maintain personal notes and favourite quotes.
<img width="1917" height="1198" alt="Screenshot 2026-12-20 162908" src="https://github.com/user-attachments/assets/68ce8b30-d298-4cad-948a-02542a209529" />

### Book Discovery
- Explore trending and popular book collections.
- Browse books through a Netflix-inspired interface.
- Discover books through visually organised collections.


### Reading Organisation
- Maintain a list of favourite books.
- Organise books by reading status.
- View completed and ongoing reads.
- Keep track of your personal reading journey.
<img width="1917" height="1198" alt="Screenshot 2026-12-20 162908" src="https://github.com/user-attachments/assets/5263b68f-32a1-4a6e-a2a6-f9d7ba5ed619" />


### Data Persistence
- Uses browser LocalStorage to save personal library information.
- Retains saved information across browser refreshes.
- Keeps personal library data separate from online search results.

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layout |
| JavaScript | Application logic and interactions |
| LocalStorage | Client-side data persistence |
| Open Library API | Online book search and metadata |

## Design

ReadLog features a cinematic interface inspired by Netflix, incorporating:

- Minimal black and red colour palette.
- Full-width featured book section.
- Visually rich book covers.
- Horizontally scrollable book collections.
- Clean typography and interactive elements.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/pingalkarshashwati/readlog-reading-tracker
```

### 2. Navigate to the project directory

```bash
cd ReadLog
```

### 3. Run the application

Open `index.html` in your browser.

No backend installation is required for the current version.

## API Integration

ReadLog uses the Open Library Search API to retrieve book information.

**Search API endpoint:**

```text
https://openlibrary.org/search.json
```

Book cover images are retrieved through the Open Library Covers API.

```text
https://covers.openlibrary.org/b/id/{cover_id}-L.jpg
```

## Future Improvements

- Personalised book recommendations.
- Advanced reading statistics and analytics.
- Reading goals and progress insights.
- More detailed book reviews and ratings.
- Improved cross-device data synchronisation.

## Project Information

| Detail | Description |
|---|---|
| Project | ReadLog – Personal Reading Tracker |
| Category | Web Development / Personal Productivity |
| Technologies | HTML, CSS, JavaScript |
| External API | Open Library API |
| Data Storage | Browser LocalStorage |

---
Website Link: https://app.netlify.com/projects/beautiful-entremet-32a6e2/manage?run=new

**ReadLog – Discover your next obsession. Track every chapter.**
## Author

**Shashwati Pingalkar**

Data Science Student | Aspiring Data Scientist
