# Daffodil Homes Ltd. (DHL) — Project Dossier

**Last updated:** 2027-01-02
**Repository:** `rashedbishal/DHL`
**Purpose:** The authoritative handover document for developers and AI assistants working on the project. Update this file whenever a phase or task changes state.

---

## 1. Project summary

Daffodil Homes Ltd. has a Laravel/Inertia/React application for a real-estate property website. The application already contains:

- a custom public theme and React/Inertia pages;
- a Laravel CMS for projects, content, media, careers, enquiries and site settings;
- project statuses for Handover, Ongoing and Upcoming;
- project detail pages, project listings and a project search/filter experience;
- an admin area for maintaining the website;
- automated backend and frontend test coverage.

The primary remaining work is content/data completion, asset preparation, end-to-end/manual QA, and deployment verification. The client has not yet supplied a complete structured data set.

**Working approach since 2027-01-02:** the requirements package has been sent to the client, but work does not wait for the reply. The site is being finished with the data received. Every assumption is listed in the admin under **To confirm**, with what the client still has to supply. That list is the source of truth for open questions; the lists in sections 5 to 7 describe the position on 2026-12-23.

**Client files are content, not code:** they are uploaded through the CMS and are never committed. The originals are kept outside the repository, and were removed from its history on 2027-01-02.

Supporting reports:

- [APP_ADAPTATION_REPORT.md](./APP_ADAPTATION_REPORT.md) — changes required in the application
- [CLIENT_REQUIREMENTS_REPORT.md](./CLIENT_REQUIREMENTS_REPORT.md) — data and media requested from the client
- [APP_ADAPTATION_SUMMARY.md](./APP_ADAPTATION_SUMMARY.md) — short implementation plan
- [CLIENT_REQUIREMENTS_SUMMARY.md](./CLIENT_REQUIREMENTS_SUMMARY.md) — concise client request list

---

## 2. Current status

### 2.1 Implemented

- [x] Laravel application and database structure
- [x] Project, location, project type, facility, tag, detail and image models
- [x] Public and admin routing
- [x] Project CMS: create, edit, delete, images and project details
- [x] Project status folders: Handover, Ongoing and Upcoming
- [x] Site settings, page content, legal pages, gallery, carousel, media and testimonials CMS
- [x] Careers, job applications and enquiry functionality
- [x] Custom public theme and reusable React components
- [x] Home page implementation
- [x] Remaining public pages have implementation and require content/data and final QA
- [x] Admin pages have implementation
- [x] Responsive image support and WebP upload optimisation
- [x] Backend automated tests pass
- [x] Frontend automated tests pass
- [x] TypeScript type-check passes
- [x] Production frontend build passes
- [x] Home banners and home statistics use the client's own buildings and real project counts (2027-01-02)
- [x] Illustrated user manual for the client's staff (see section 13)
- [x] Asset and CMS dimension assessments documented in the adaptation and client reports

### 2.2 Not yet complete

- [ ] Client data structured and approved
- [x] Real project records loaded in the development database: 18 handover, 7 ongoing
- [ ] Final official logo and logo variants confirmed
- [ ] Missing/final project images uploaded
- [ ] Floor plans converted to approved web-ready formats
- [ ] Project descriptions and unit specifications completed
- [ ] All public page copy supplied and reviewed
- [ ] Final contact/social/trade-license information supplied
- [ ] Directors, careers, testimonials and media content supplied
- [ ] QA in browsers other than Chrome, and on real phones (Chrome desktop and phone-size QA is done, see 2.4)
- [ ] Staging deployment and client acceptance
- [ ] Production deployment and monitoring

### 2.3 Verification snapshot

| Check | Result |
|---|---|
| Backend Pest suite | 152 tests passed, 1031 assertions |
| Frontend Vitest suite | 87 tests passed |
| Frontend TypeScript | `tsc --noEmit` passed |
| PHPStan, Pint, `vp check resources` | Passed |
| Production frontend build | Passed |

Recorded 2027-01-02. Build or test output should be re-recorded after future changes.

### 2.4 Website and CMS QA (2027-01-02)

Done in headless Chrome against an isolated copy of the app with its own database.

| Area | Result |
|---|---|
| All 44 public pages, desktop and phone size | No errors, broken images, missing alt texts or sideways scroll |
| 52 admin pages on desktop, 38 admin screens at phone size | No errors |
| Project create, edit, photos, status change, delete | Passed |
| Floor plans: upload, Find rooms, reading names and sizes, join, undo, rectangles, shapes, links between plans, delete, public view | Passed |
| Facilities, tags, banners, home text, statistics, About, MD message, services, directors, legal pages, SEO | Saved and seen on the website |
| News, gallery photo and video, testimonials, pop-up on and off | Passed |
| Enquiry form, Excel download, job post, application with CV, closing a job | Passed |
| Settings, logos, profile name, password change followed by a new sign-in | Passed |
| Property search, type filters, photo viewer, phone menu, sitemap, robots, 404 page | Passed |

Found and fixed during this QA:

- The home banners ignored the pictures uploaded in the CMS. They now show them, and the banner title links to its project.
- The featured-project slider ignored the project photos.
- Home service cards, the "why" heading, the last home text and the trade license were editable but never shown. They now appear.
- The header showed the dark logo on the dark theme, and the menu wrapped on medium screens.
- The round chat buttons covered the floor plan buttons on phones. The plan buttons now sit on the left below 1024 px.
- The four built-in home pictures were PNG files of 2.5 to 3 MB each (10 MB in all). They are now WebP, 0.7 MB in all.
- Picture fields accepted only WebP under 300 KB. They now take any JPG, PNG or WebP photo (limits in 2.5).

Known and still open:

- **Years of experience (12)** on the home page is a sample figure. TO BE CHANGED when the client gives the real one (Statistics, both groups, and the About page badge). It is open in the To confirm list as "Home banners and statistics".
- **Prices** are shown to visitors on project cards and project pages (decided 2027-01-02), but no project has a price yet. An empty price is hidden.
- The production server needs `upload_max_filesize` 10 MB (videos) and `post_max_size` about 32 MB (several gallery photos at once), and **FFmpeg** installed. Without FFmpeg, videos are stored as uploaded.
- Project tags, testimonial rating and property type, and gallery descriptions are stored but not shown.
- Not tested: the chatbot (needs an API key), real email delivery, other browsers, load and security testing.

### 2.5 File size limits

| File | Largest upload | What visitors download |
|---|---|---|
| Photo or floor plan | 1 MB. The browser shrinks bigger photos to fit before sending, so staff can choose any photo | WebP compressed to 300 KB or less (`ImageOptimizer::STORED_KB`) |
| Logo | 1 MB, shrunk in the same way | WebP, at most 800 px |
| Gallery video | 10 MB | MP4, at most 1280 px, compressed by FFmpeg (`VideoOptimizer`). In a test, a 9 MB clip became 1 MB |
| Floor plan PDF | 2 MB | The same file, only when a visitor clicks Download |
| CV from an applicant | 5 MB | Never public |

Photos may be JPG, PNG or WebP; videos MP4, MOV or AVI.

### 2.6 Building photos are always 3:4

Decided 2027-01-02. Every photo of a building has one shape on every screen: **3:4, upright, best 1500 × 2000 px**.

- It applies to the project thumbnail, the project gallery and the home banners.
- Staff cannot choose a crop. A photo of another shape is refused in the browser (`refuseShape` in `image-specs.ts`) and again on the server (`App\Rules\BuildingPhoto`, 1% tolerance, phone rotation respected).
- Photos uploaded before the rule still work. Only new uploads are checked. An old wide banner picture is replaced on the home page by the linked project's first photo.
- Phones show 2 project cards in a row.
- All other pictures have a recommended shape only. Gallery page photos and floor plans are never cut.

What we still need for this from the client:

- **Daffodil Haque Plaza and Daffodil Mannaf Villa:** bigger originals. The photos we have are 167 × 266 px and look soft.
- **Daffodil A.H.M.R Garden:** an upright photo. The one we have is wide. An edited 3:4 copy is ready at `storage/app/private/edited-photos/daffodil-ahmr-garden-3x4.jpg` (not in git); upload it as the thumbnail and first gallery photo until the client sends a real one.
- **The other projects:** a 3:4 version of each photo. Most are upright but not exactly 3:4, so about 6% is cut at the edges today.

Home page on a phone before this redesign: 2.6 MB in all, of which 1.6 MB pictures, when scrolled to the end.

### 2.7 Colours: light and dark

Decided 2027-01-02. Both themes come from the logo (blue `#2e3192`, yellow `#ffde00`) and cover the website, the admin and the sign-in pages.

| Role | Light | Dark |
|---|---|---|
| Page | `#ffffff` | `#14163f` |
| Sections and cards | `#f3f4fb` | `#1b1e55` |
| Headings and strong text | `#23266f` | `#ffffff` |
| Normal text | `#4b4e6d` | `#c9cbe6` |
| Icons and accents | `#2e3192` | `#ffde00` |
| Main buttons | `#ffde00` with `#14163f` text | the same |

- The values live in one place, at the top of `resources/css/app.css` (`--tone-*`). Components use the roles, never a fixed colour.
- The first visit follows the device. The sun/moon button in the header (`theme-switch.tsx`) saves a choice in the `appearance` cookie, shared with the admin.
- `.theme-light` keeps the header white in both themes, for the logo. `.theme-dark` keeps words over photos light on dark (page titles over a picture, the closing section, the photo and floor plan viewers).
- Yellow is never text on white: its contrast there is only 1.3 to 1.

### 2.6 Automatic room detection (Find rooms)

In the floor plan editor, **Find rooms** marks the rooms of an uploaded plan and fills in the names and sizes written in them. Staff check them, join or redraw the wrong ones, and save.

- It runs in the admin's browser. The server does no work, so it runs on shared hosting. No AI service, key or fee.
- **Finding rooms** (`resources/js/lib/detect-rooms.ts`) is image analysis, not a trained model. It finds the walls and closes the doors and windows in them; every enclosed space is a room. Open ground floors are split by floor colour, without the lawn and the road, and the line between two floors is continued under parked cars. The picture is shrunk by our own code, because every browser does that differently and the result must be the same everywhere.
- **Reading text** (`read-rooms.ts`, `room-text.ts`) uses Tesseract (`tesseract.js`, `tesseract.js-core`, `@tesseract.js-data/eng`). Its files are served from our own website. They add about 7 MB to the hosting space and are downloaded only when an admin clicks Find rooms, never by visitors.
- Only known room names are accepted. A size is kept only when it fits the room's shape and the scale of the other rooms. Anything doubtful stays empty.
- It never changes areas, names or sizes that already exist.
- With `vp dev` the browser (Chrome and Firefox each in their own way) refuses background workers, because the scripts come from another port. The search then runs in the page, which freezes for a few seconds. The built website does not freeze.

Tried on the 16 plans received and 2 demo plans (2027-01-02), judged by eye. It takes 7 to 25 seconds, depending on the plan.

| Plans | Result |
|---|---|
| Plain drawings (demo) | Every room and name right |
| Apartment and typical floors | Nearly all rooms right. Usually one to three to fix: a lift joined with its lobby, or two rooms in one box |
| Green typical floor | Nearly all rooms right, and every veranda has its own box. One bathroom box stops short of its toilet |
| Ground floors (all five) | Every space found, with parking bays and driveway. Stairs and lobby are one box where no wall divides them. Rojonigondha: the guard room's box includes the steps beside it |
| Names | Most are read. Parking bays have no name on the drawing, and letters crossed by a door line (Guard, Rose Garden) are left empty |
| Sizes | Roughly a third are read on the client's drawings, because the letters are very small |

---

## 3. Technology and architecture

### 3.1 Stack

- PHP 8.3
- Laravel 13
- Inertia Laravel 3
- React 19
- TypeScript 5
- Tailwind CSS 4
- Pest 4
- Vitest 5 / Testing Library
- Vite / Vite Plus
- SQLite currently usable for development; production database decisions remain deployment-specific

### 3.2 Important application areas

| Area | Location |
|---|---|
| Public routes | `routes/web.php` |
| Admin routes | `routes/admin.php` |
| Public React pages | `resources/js/pages/public/` |
| Admin React pages | `resources/js/pages/admin/` |
| Shared site components | `resources/js/components/site/` |
| Project/admin controllers | `app/Http/Controllers/Site/` and `app/Http/Controllers/Admin/` |
| Project models | `app/Models/Properties/`, `app/Models/Config/` and `app/Models/Visual/` |
| Database migrations | `database/migrations/` |
| Reference/demo seeders | `database/seeders/` |
| Automated PHP tests | `tests/` |
| Automated frontend tests | `resources/js/**/*.test.tsx` and `resources/js/**/*.test.ts` |

### 3.3 Project status model

The CMS recognizes project types named:

1. `Handover Project`
2. `Ongoing Project`
3. `Upcoming Project`

Status determines a public tab and storage folder:

| Status | Public URL | Storage folder |
|---|---|---|
| Handover | `/handover` | `properties/handoverProject` |
| Ongoing | `/ongoing` | `properties/ongoingProject` |
| Upcoming | `/upcoming` | `properties/upcomingProject` |

The matching is name-based so database IDs do not need to stay fixed.

---

## 4. Client asset inventory

### 4.1 Supplied location

`/media/saadman/data3/Projects/DHL assets` (outside the repository)

The assets folder contains the following top-level items:

- `Daffodil Homes Ltd/Hand Over Project/`
- `Daffodil Homes Ltd/On going poject/`
- `Daffodil Homes Ltd/Up coming Project/` (present but empty)
- `For Logo.jpeg`

The total provided asset set measured for this dossier contains 83 files totaling approximately 1.283 GB:

- 35 `.jpg`
- 13 `.jpeg`
- 19 `.ai`
- 16 `.cdr`
- 1 `For Logo.jpeg`

The duplicate count includes different format/source versions of the same project or floor plan.

### 4.2 Handover project assets

The `Hand Over Project` folder contains 17 JPEG files. Project names and addresses are present in the filenames. The numbered sequence includes project 09 and 10 combined in one filename and appears to omit 08 in the numbered list.

Examples:

- D. Quazi Homes
- Emdad Garden
- Daffodil Nirjhor
- Daffodil Dilara Garden
- Daffodil Sarif Villa
- DAFFODIL SHOPNACHURA
- Daffodil Bandhan
- Daffodil Mannaf Villa + Daffodil Haque Plaza
- Daffodil Milon Kunjo
- Daffodil Ishmat Villa
- Daffodil Setara Garden
- Daffodil Sornalata
- Daffodil N.H Garden
- Daffodil AYESHA CASTLE
- Daffodil HM Garden
- Daffodil Sayeda Villa
- Shwapnu Bilash

This folder currently provides usable identification and one visual asset per filename, but it does not provide a structured project record.

### 4.3 Ongoing project assets

Seven numbered project folders are visible for ongoing projects:

1. Daffodil Green Villa
2. Daffodil T.M Garden
3. Daffodil S.M Garden
4. Daffodil Rojonighondha
5. Rose Garden
6. Daffodil S.M Garden appears again as a duplicate/numbering issue
7. Daffodil A.H.M.R Garden
8. Ansaries Garden

The numbering at item 6 is inconsistent: `03.` and `6.` both refer to Daffodil S.M Garden. The assets under item 6 duplicate the S.M Garden assets found under item 3.

The detailed folders for Green, T.M Garden, S.M Garden and Rojonighondha contain:

- one or more exterior/project images;
- ground-floor plans;
- type/floor plans;
- JPG exports;
- original AI files;
- CorelDRAW files for S.M Garden.

Rose Garden, Ansaries Garden and A.H.M.R Garden currently contain only one JPEG each. The asset filenames contain project names and addresses, but no project records or specifications.

### 4.4 Upcoming project assets

The upcoming project folder is empty. No upcoming project data or media has been supplied.

### 4.5 Logo

`For Logo.jpeg` is a 1345 x 1700 JPEG supplied as a fallback. It is not a final confirmed logo package unless the client approves it as such. A production logo requires a transparent SVG or PNG and, preferably, an inverse variant.

---

## 5. Client data versus current project structure

**Used since 2027-01-02.** `For Logo.jpeg` is a calendar page; the logo on it is only about 140 px wide. It was redrawn as a sharp vector with the same shapes and colours (blue `#2e3192`, yellow `#ffde00`). The client should approve the redraw or send the original vector file.

- Website header and footer: uploaded in Settings (`logo`), so staff can replace it. Its colours are never changed: it always has white behind it. The old second logo for dark backgrounds was removed from Settings (the `logo_inverse` column is unused).
- Files to upload on another database: git-ignored `storage/app/private/brand/` (`dhl-logo`, as SVG and PNG).
- Admin and sign-in page: `app-logo-icon.tsx`.
- Browser and phone icons, in `public/`: `favicon.ico` (16, 32, 48), `favicon.svg`, `favicon-96x96.png`, `apple-touch-icon.png`, and `icon-*.png` through `site.webmanifest`. The small ones show only the roof, because the letters cannot be read at that size. After changing them, raise `?v=` in `app.blade.php`.

### 5.1 Direct mappings

| Supplied data | Current CMS field or structure | Match result |
|---|---|---|
| Project name in folder/filename | `projects.name` | Partial: filenames are a source, not normalized records |
| Project address in folder/filename | `projects.address` | Partial: usable text, needs verification |
| Hand Over / On going / Up coming folder | `project_types.name` | Good conceptual match |
| Project plot, road, block and location text | `projects.address` | Usable, but location taxonomy still missing |
| District/city in address | `locations.name` | Not currently structured; Dhaka is the only obvious validated city |
| Exterior/project JPEG | project thumbnail or gallery | Partially usable after review and WebP conversion |
| Floor-plan JPG | project gallery/media | No dedicated CMS floor-plan field; currently can be stored as project gallery images |
| Ground floor/type/floor plan names | project image filenames/metadata | No plan category or unit-type relationship in the schema |
| AI/CDR originals | source archive only | Not browser/web assets |
| Logo fallback JPEG | `site_settings.logo` | Usable as fallback only, not a production logo package |

### 5.2 Database fields missing from the supplied assets

The project table supports:

- official name
- unique internal project ID
- address
- Google Map URL
- floors
- size
- description
- surroundings
- price
- construction start date
- handover date
- featured state
- project type
- location
- thumbnail
- gallery
- details
- facilities
- tags

The supplied assets do not include a structured source for most of these fields.

### 5.3 Floor-plan data gap

Floor-plan JPG and original artwork exist for several ongoing projects, but the application does not have a dedicated floor-plan model or unit-type model. Plan files are only distinct because of filenames such as Ground Floor, 1st to 7th Floor, Type-A or Typical Floor.

Before implementation, decide:

1. whether plans should appear in the project gallery;
2. whether each plan needs a title and plan-type category;
3. whether each plan belongs to an apartment/unit type;
4. whether plan dimensions and unit details should be visible;
5. whether AI/CDR originals should be downloadable or only retained by the team.

No database change is required for basic gallery display, but a dedicated plan structure will require migration/model/form work.

### 5.4 Potential structural discrepancies

| Discrepancy | Handling recommendation |
|---|---|
| Folder spelling/numbering uses `poject`, `Hand Over`, `Up coming` | Do not import folder names literally; map to the three seeded project types |
| Ongoing 03 and 06 both refer to S.M Garden | Confirm whether they are duplicate folders or two different project records |
| Handover 09 and 10 are combined in one filename | Split into separate records only after confirmed names and assets |
| Missing Handover 08 and location of Handover 10 | Confirm complete handover numbering and missing assets |
| Address text exists but locations are missing | Normalize district/city in a location field and preserve full address separately |
| Filename-only project metadata | Create an approved spreadsheet/structured import record |
| AI/CDR and browser raster assets mix in source folders | Keep originals in archive; publish WebP/JPEG exports only |
| Large JPG/JPEG assets and high pixel counts | Optimize and resize through the existing image pipeline; do not host originals as web images |
| Several JPEGs include likely duplicate or export artifacts | Review/approve each as thumbnail, gallery or floor plan |
| Logo is square/portrait and may have background | Request transparent vector/PNG and inverse color variant |

---

## 6. Website content requirements

The following requirements are based on fields currently exposed by the website and CMS.

### 6.1 Mandatory before real launch

The client must provide or approve:

1. **Official logo package**
   - primary logo
   - inverse logo
   - SVG where available
   - transparent PNG fallback
   - favicon/app icon

2. **Complete project data spreadsheet or CMS data**
   - official project name
   - unique project ID
   - project status
   - full address
   - district/city/location
   - Google Maps link
   - project size/land area
   - floor count
   - price or price-on-call decision
   - construction start date
   - handover date
   - description
   - surroundings
   - apartment/unit sizes
   - bedrooms/bathrooms/balconies/kitchens
   - living/dining, parking and garage fields
   - apartment direction
   - facilities
   - tags/categories
   - featured-project list

3. **Approved project images**
   - exterior/cover image for every project
   - high-quality gallery images
   - floor-plan images as web exports
   - image usage rights/approval

4. **Upcoming projects**
   - project names and statuses
   - project data
   - approved renderings or project images

5. **Contact and company data**
   - official office address
   - office hours
   - primary and secondary phone numbers
   - contact and enquiry email
   - WhatsApp number
   - Facebook, Instagram, LinkedIn, YouTube and X URLs
   - trade license number
   - copyright text

6. **Page copy and SEO**
   - Home hero/about/stats/testimonials copy
   - About page copy
   - Managing Director name, title, photo and message
   - Director data and photos
   - Service descriptions and features
   - final SEO title, description and keywords for major pages
   - legal/privacy/terms/refund policy text

### 6.2 Required for complete CMS functionality

- final career-page settings;
- job openings and descriptions;
- media coverage articles and publication links;
- testimonial names, roles, companies, ratings and photos;
- home carousel titles, descriptions and banner images;
- gallery categories and approved photos/videos;
- popup enabled/disabled state and approved popup image/link;
- official social and enquiry configuration.

### 6.3 Strongly recommended assets

- 3–5 high-quality home-page banner photos, exactly 3:4 upright (see 2.6);
- project thumbnail and gallery photos, exactly 3:4 upright, 1500 × 2000 px;
- current construction photos for ongoing projects;
- inauguration/handover event photos;
- project renderings for upcoming projects;
- short videos and/or YouTube links;
- downloadable approved floor-plan PDFs;
- a concise company brochure.

---

## 7. Immediate actions and decisions

### 7.1 Client questions

The following must be confirmed with the client:

- [ ] Is `For Logo.jpeg` approved, or will a final logo be supplied tomorrow?
- [ ] Is Daffodil S.M Garden in folders 03 and 06 one project or two?
- [ ] Are Handover 09 Mannaf Villa and 10 Haque Plaza separate projects?
- [ ] Which Handover project, if any, belongs to missing number 08?
- [ ] Are the 17 handover image files and 7/8 ongoing project candidates the complete project lists?
- [ ] Which project is `Rose Garden`, `Ansaries Garden`, `Daffodil A.H.M.R Garden`, and how should they be classified/statused?
- [ ] Which files are approved cover images?
- [ ] Which files are approved gallery images?
- [ ] Which JPG floor plans correspond to each unit type?
- [ ] Are floor-plan downloads required?
- [ ] What are all project prices and whether they should be public?
- [ ] What exact data can be displayed for construction dates and handover dates?
- [ ] Which offices, locations and addresses are official?
- [ ] What is the approved WhatsApp number and office email?

### 7.2 Team decisions

- [ ] Approve the project requirement list before sending it to the client
- [ ] Decide whether floor plans need a dedicated CMS structure
- [ ] Approve a project-data spreadsheet template
- [ ] Decide image naming and project-ID convention
- [ ] Define minimum content required to publish a project
- [ ] Assign content review and source of truth owners

---

## 8. Recommended project data template

A client-supplied spreadsheet or CMS-ready file should include one row per project and the following columns:

```text
project_id
name
status
address
district_location
google_map_url
project_size
floors
price
construction_start_date
handover_date
description
surroundings
apartment_size
bedroom
bathroom
balcony
kitchen
living_dining
parking
garage_no
garage_size
apartment_direction
facilities
tags
featured
cover_image_filename
gallery_image_filenames
floor_plan_titles
floor_plan_filenames
youtube_video_id_or_url
```

Plan filenames should include the project ID and plan title, for example:

```text
DHL-001-ground-floor.jpg
DHL-001-type-a.jpg
```

---

## 9. Change handling

For this project to remain maintainable:

- do not add floor-plan data into unstructured description text if unit plan pages are required;
- do not change project IDs after links/images exist;
- keep filenames and project names synchronized;
- preserve AI/CDR source assets outside public storage;
- convert web assets to WebP or approved optimized JPG/PNG through the existing pipeline;
- use `project_type_id` and `location_id` relationships instead of duplicating status/location strings;
- review every real asset for licensing and usage rights;
- keep placeholders/demo projects separate from production records and remove them before launch;
- update this dossier whenever a task or requirement is confirmed.

---

## 10. Progress tracker

### P0 — Foundation

- [x] P0.1 Initialize Laravel application
- [x] P0.2 Configure database and migrations
- [x] P0.3 Configure Inertia and React
- [x] P0.4 Configure Tailwind/theme foundation
- [x] P0.5 Configure authentication and admin access
- [x] P0.6 Set up automated test infrastructure

### P1 — Backend and CMS

- [x] P1.1 Implement project models and project types
- [x] P1.2 Implement locations, facilities and tags
- [x] P1.3 Implement project details and attachments
- [x] P1.4 Implement project create/edit/delete
- [x] P1.5 Implement project gallery and thumbnail uploads
- [x] P1.6 Implement status-specific project storage
- [x] P1.7 Implement site settings
- [x] P1.8 Implement page content CMS
- [x] P1.9 Implement legal pages
- [x] P1.10 Implement gallery/carousel/media/testimonials
- [x] P1.11 Implement career and application workflows
- [x] P1.12 Implement enquiry workflow
- [ ] P1.13 Confirm all backend fields against final client requirements
- [x] P1.14 Add proper floor-plan support — approved for implementation
- [x] P1.14.1 Create project floor-plan migration and model
- [x] P1.14.2 Add floor-plan web preview and PDF upload support
- [x] P1.14.3 Add floor-plan title, unit type, floor range and sort order fields
- [x] P1.14.4 Add floor-plan create/edit/delete in project admin
- [x] P1.14.5 Add labeled Floor Plans section to project detail page
- [x] P1.14.6 Test floor-plan CRUD, validation and public display
- [x] P1.15 Complete real-data import process
- [x] P1.16 Add the "To confirm" list of client data gaps to the admin

### P2 — Public frontend

- [x] P2.1 Implement custom public theme
- [x] P2.2 Implement home page
- [x] P2.3 Implement project listing and status tabs
- [x] P2.4 Implement project detail page
- [x] P2.5 Implement About page
- [x] P2.6 Implement Services page
- [x] P2.7 Implement Directors pages
- [x] P2.8 Implement Gallery and Media pages
- [x] P2.9 Implement Contact page
- [x] P2.10 Implement Career page
- [x] P2.11 Implement legal/error pages
- [ ] P2.12 Replace placeholder/demo content with approved content
- [ ] P2.13 Test all public pages with real data
- [x] P2.14 Verify floor-plan presentation
- [x] P2.14.1 Add public floor-plan cards and full-size preview
- [ ] P2.15 Verify mobile layouts
- [ ] P2.16 Verify desktop layouts at agreed breakpoints
- [ ] P2.17 Verify accessibility basics

### P3 — Admin frontend

- [x] P3.1 Implement admin dashboard
- [x] P3.2 Implement projects admin
- [x] P3.3 Implement settings/admin content screens
- [x] P3.4 Implement career/application admin
- [x] P3.5 Implement enquiry admin
- [ ] P3.6 Test all admin workflows with real content
- [x] P3.7 Add or adjust floor-plan workflow if approved
- [x] P3.7.1 Add project floor-plan fields and upload/delete workflow
- [x] P3.8 Document admin operating procedure: the user manual, section 13

### P4 — Client data and assets

- [x] P4.1 Inventory received assets — **complete**
- [x] P4.1.1 Inventory Handover assets
- [x] P4.1.2 Inventory Ongoing assets
- [x] P4.1.3 Confirm Upcoming folder is empty
- [x] P4.1.4 Record logo fallback
- [x] P4.1.5 Keep received assets outside the repository (the copy in `assets/client-provided/` was removed)
- [x] P4.1.6 Create fillable project requirements workbook
- [ ] P4.2 Obtain and approve complete project spreadsheet
- [ ] P4.3 Obtain/confirm every project status
- [x] P4.4 Resolve Daffodil S.M Garden duplicate: folders 03 and 6 are identical, so it is one project
- [ ] P4.5 Resolve Handover numbering/combined record: Mannaf Villa and Haque Plaza are separate projects (the brochure gives each its own address); number 08 is still unknown
- [ ] P4.6 Obtain missing/remaining project assets
- [ ] P4.7 Obtain official logo package
- [ ] P4.8 Obtain page copy and SEO content
- [ ] P4.9 Obtain company/contact/social data
- [ ] P4.10 Obtain director/team content
- [ ] P4.11 Obtain career/media/testimonial/gallery content
- [ ] P4.12 Approve and optimize web assets
- [ ] P4.13 Prepare and validate source archive

### P5 — Testing

- [x] P5.1 Backend automated suite
- [x] P5.2 Frontend unit/component suite
- [x] P5.3 TypeScript validation
- [x] P5.4 Production frontend build
- [ ] P5.5 Cross-browser desktop QA
- [x] P5.6 Mobile QA at phone size in Chrome (real devices still to do)
- [x] P5.7 Project CRUD end-to-end QA
- [x] P5.8 Enquiry/career end-to-end QA
- [x] P5.9 Search/filter QA with real projects
- [x] P5.10 Image upload/resize/delete QA
- [x] P5.11 SEO and sitemap QA
- [ ] P5.12 Security and authorization QA
- [ ] P5.13 Performance QA
- [ ] P5.14 Accessibility QA
- [ ] P5.15 Bug fixes and retest

### P6 — Deployment and handover

- [ ] P6.1 Finalize hosting/deployment environment
- [ ] P6.2 Configure production environment variables
- [ ] P6.3 Configure database migrations and seeding
- [ ] P6.4 Configure media storage/backups
- [ ] P6.5 Configure email delivery
- [ ] P6.6 Configure domains/DNS/SSL
- [ ] P6.7 Remove demo/placeholder data
- [ ] P6.8 Run final production build
- [ ] P6.9 Deploy staging
- [ ] P6.10 Client staging review
- [ ] P6.11 Apply approved fixes
- [ ] P6.12 Deploy production
- [ ] P6.13 Final smoke test
- [ ] P6.14 Handover admin credentials and documentation
- [ ] P6.15 Handover source/data backup procedure

---

## 11. Development conventions

- Update this dossier before changing project scope or status.
- Check off only tasks that are complete and verify them.
- Keep client-provided originals in the assets folder or approved source storage; do not commit large originals to the application repository unless explicitly requested.
- Use existing Laravel migrations/models/controllers rather than bypassing the CMS.
- Keep project status names aligned with the three reference names.
- Use WebP through `ImageOptimizer` for public uploads.
- Run targeted tests for changed areas, then run the relevant project suite.
- Record test/build results in this dossier after substantial milestones.
- When an admin screen or a visible page changes, update the user manual in the same piece of work (section 13).
- Do not present placeholder/demo content as final client content.

---

## 12. Short handover checklist for the next AI or developer

1. Read this dossier fully.
2. Inspect `routes/web.php`, `routes/admin.php`, project controllers and project migrations.
3. Verify the received assets against the approved project spreadsheet.
4. Resolve project duplicate and numbering questions with the client.
5. Create or import production project records.
6. Prepare approved web-ready images and floor plans.
7. Replace placeholder page content and demo records.
8. Complete manual QA.
9. Update P4 and P5 task checkboxes.
10. Proceed only through P6 after client content approval.

---

## 13. User manual

**State:** version of 2027-01-02, complete for every current CMS feature. Living document.
**Readers:** the client's staff, with no computer training. Very easy words, short sentences, one action per step.

| Item | Location |
|---|---|
| Manual to give to the client | `docs/user-manual/DHL-User-Manual.pdf` (129 pages, clickable contents, index and links) |
| Same manual for a browser | `docs/user-manual/DHL-User-Manual.html` (keep it beside the `images` folder) |
| Order of parts and chapters | `docs/user-manual/contents.txt` |
| Text, one file per chapter | `docs/user-manual/content/` |
| Screenshots, named `<capture script>-<name>.webp` | `docs/user-manual/images/` |
| Builder and screenshot scripts | `docs/user-manual/tools/` |

The PDF and the HTML are generated. Do not edit them by hand.

### 13.1 Coverage

| Part | Chapters |
|---|---|
| 1 Start here | Welcome, signing in, the admin screen, everyday actions, rules for pictures and videos |
| 2 Your projects | Add a project, floor plans, change a project, facilities and tags |
| 3 The home page | Banners, words, statistics |
| 4 The other pages | About and MD message, services, directors, legal pages, SEO |
| 5 News, photos and notices | Media coverage, gallery, testimonials, pop-up |
| 6 Messages and jobs | Enquiries, career page, job posts, applications |
| 7 Settings and help | Website settings, login, To confirm list, problems, "Where do I change…?" |

Not covered: the chatbot (no admin screen) and server work such as email set-up and backups.

### 13.2 Adding or changing something

**Reorganise, do not append.** A new feature goes where a reader would look for it.

1. Decide where it belongs: a new step or section in an existing chapter, or a new chapter in the right part. Move or split older sections when that reads better.
2. Write it in `content/`. Every heading needs an `{#id}`. Keep existing ids, because links use them.
3. Add `@index word; word` under the heading. These words make the A to Z index.
4. For a new chapter, add its file name to `contents.txt` in the right place. Chapter, section and page numbers, the contents and the index follow by themselves.
5. Also update "Where do I change…?" and, if needed, "Problems and answers" and the picture size table.
6. Retake the screenshots that changed (13.3).
7. Run `node docs/user-manual/tools/build.mjs`. It refuses to build when a link or picture is missing, a picture is unused, or a chapter is not in the order file.
8. Record the change in 13.4.

Writing format: `![admin](name) caption` shows a picture (`admin` or `web`, with `-phone` for phone pictures). `> tip:`, `> careful:` and `> check:` make the coloured boxes. In steps, `Number **3**: click Save` prints a red circle 3, matching the circle in the picture.

### 13.3 Retaking screenshots

The scripts in `tools/capture/` use the admin like a person, draw the red boxes and save the pictures. A save that fails stops the script, so they also work as an end-to-end test.

- **Never run them on the real website or a shared database.** They add and delete content.
- Use a separate copy of the app with its own database and storage, and a demo admin called `admin@example.com`. The scripts refuse any other login.
- Make the sample files with `tools/demo-files.py`, set `DEMO_URL`, `DEMO_EMAIL`, `DEMO_PASSWORD` and `DEMO_FILES`, then run `tools/run.sh` (all) or `tools/run.sh projects+plans` (some).

### 13.4 Manual history

| Date | Change |
|---|---|
| 2027-01-02 | First version: 7 parts, 30 chapters, 93 sections, 134 pictures, 245 index words |
| 2027-01-02 | Photos convert by themselves: chapter 5 rewritten and the converter steps removed. Prices are public: new section "Change or hide the price". Affected screenshots retaken. Now 94 sections, 131 pictures, 253 index words |
| 2027-01-02 | New size limits for videos and PDFs; floor plan pictures on a phone retaken |
| 2027-01-02 | Floor plans chapter: new first section "Which file to use" (JPG or PNG, not AI or CDR). Now 95 sections, 259 index words |
| 2027-01-02 | Floor plans chapter reorganised around **Find rooms**: find, name, join, then draw only what was missed. Pictures retaken. Now 97 sections, 134 pictures, 265 index words |
| 2027-01-02 | Floor plans chapter: **Find rooms** now also reads names and sizes, so Step 5 became "Check every name and size". Two pictures retaken. Now 97 sections, 134 pictures, 266 index words |
| 2027-01-02 | "Pictures and videos: the rules" rewritten: kinds of file, size limits, and the 3:4 rule for building photos with crop steps. New: icons for the values on the About page. Website pictures retaken after the redesign. Now 99 sections, 137 pictures, 286 index words |
| 2027-01-02 | Company logo and the new light and dark colours: all pictures retaken, new section "Light and dark website" |

### 13.5 Ideas for later

- A Bangla version (English only for now, decided 2027-01-02).
- Replace the sample website address in "Sign in" when the real domain is known.
